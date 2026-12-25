import { toast } from "react-hot-toast"
import { studentEndpoints } from "../apis"
import { apiConnector } from "../apiconnector"
import rzpLogo from "../../assets/Logo/rzp_logo.png"
import { setPaymentLoading } from "../../slices/courseSlice"
import { removeCourses } from "../../slices/cartSlice"
import { getUserDetails } from "./profileAPI"

const { COURSE_PAYMENT_API, COURSE_VERIFY_API } = studentEndpoints
let checkoutScript
let checkoutActive = false

function loadCheckout() {
  if (window.Razorpay) return Promise.resolve()
  checkoutScript ??= new Promise((resolve, reject) => {
    const script = document.createElement("script")
    script.src = "https://checkout.razorpay.com/v1/checkout.js"
    function fail() {
      clearTimeout(timeout)
      checkoutScript = undefined
      script.remove()
      reject(new Error("Could not load checkout"))
    }
    const timeout = setTimeout(fail, 10000)
    script.onload = () => {
      clearTimeout(timeout)
      if (window.Razorpay) resolve()
      else fail()
    }
    script.onerror = fail
    document.body.appendChild(script)
  })
  return checkoutScript
}

export async function buyCourse(token, courses, user, navigate, dispatch) {
  if (checkoutActive || !courses.length) return
  checkoutActive = true
  dispatch(setPaymentLoading(true))
  function finish() {
    checkoutActive = false
    dispatch(setPaymentLoading(false))
  }
  const opening = toast.loading("Opening checkout…")
  const headers = { Authorization: "Bearer " + token }
  try {
    await loadCheckout()
    const { data } = await apiConnector("POST", COURSE_PAYMENT_API, { courses }, headers)
    if (!data.success) throw new Error(data.message)
    const { id, amount, currency } = data.message
    let verifying = false
    const checkout = new window.Razorpay({
      key: data.key,
      order_id: id,
      amount,
      currency,
      name: "StudyNotion",
      image: rzpLogo,
      prefill: { name: user?.firstName, email: user?.email },
      modal: { ondismiss: () => { if (!verifying) finish() } },
      handler: async (confirmation) => {
        verifying = true
        const verification = toast.loading("Verifying payment…")
        try {
          const result = await apiConnector("POST", COURSE_VERIFY_API, confirmation, headers)
          if (!result.data.success) throw new Error(result.data.message)
          dispatch(removeCourses(courses))
          await dispatch(getUserDetails(token))
          toast.success("Payment verified. Your courses are ready.")
          navigate("/dashboard/enrolled-courses")
        } catch (error) {
          toast.error(error.response?.data?.message || "Could not verify payment")
        } finally {
          toast.dismiss(verification)
          finish()
        }
      },
    })
    checkout.on("payment.failed", () => toast.error("Payment failed. Try again in checkout."))
    checkout.open()
  } catch (error) {
    toast.error(error.response?.data?.message || error.message || "Could not open checkout")
    finish()
  } finally {
    toast.dismiss(opening)
  }
}
