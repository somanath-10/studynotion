import { toast } from "react-hot-toast"
import { setLoading, setSignupData, setToken } from "../../slices/authSlice"
import { resetCart } from "../../slices/cartSlice"
import { setUser } from "../../slices/profileSlice"
import { apiConnector } from "../apiconnector"
import { endpoints } from "../apis"

const { SENDOTP_API, SIGNUP_API, LOGIN_API, RESETPASSTOKEN_API, RESETPASSWORD_API } = endpoints

function submitRequest(url, data, fallback, onSuccess) {
  return async (dispatch) => {
    dispatch(setLoading(true))
    try {
      const response = await apiConnector("POST", url, data)
      if (!response.data.success) throw new Error(response.data.message)
      onSuccess(response.data, dispatch)
    } catch (error) {
      toast.error(error.response?.data?.message || fallback)
    } finally {
      dispatch(setLoading(false))
    }
  }
}

export function sendOtp(email, navigate) {
  return submitRequest(SENDOTP_API, { email }, "Could not send the verification code", () => {
    toast.success("Verification code sent")
    navigate?.("/verify-email")
  })
}

export function signUp(accountType, firstName, lastName, email, password, confirmpassword, otp, navigate) {
  return submitRequest(
    SIGNUP_API, { accountType, firstName, lastName, email, password, confirmpassword, otp },
    "Could not create the account", (_data, dispatch) => {
      dispatch(setSignupData(null))
      toast.success("Account created")
      navigate("/login", { replace: true })
    },
  )
}

export function login(email, password, navigate, returnTo) {
  return submitRequest(LOGIN_API, { email, password }, "Could not sign in", ({ token, user }, dispatch) => {
    dispatch(setToken(token))
    dispatch(setUser(user))
    toast.success("Signed in")
    const destination = typeof returnTo === "string" && /^\/(?:dashboard(?:\/|$)|view-course\/)/.test(returnTo) &&
      !returnTo.includes("\\") ? returnTo : "/dashboard/my-profile"
    navigate(destination, { replace: true })
  })
}

export function clearSession() {
  return (dispatch) => {
    dispatch(setToken(null))
    dispatch(setUser(null))
    dispatch(setSignupData(null))
    dispatch(resetCart())
  }
}

export function logout(navigate, destination = "/") {
  return (dispatch) => {
    dispatch(clearSession())
    toast.success("Logged out")
    navigate(destination)
  }
}

export function getPasswordResetToken(email, setEmailSent) {
  return submitRequest(RESETPASSTOKEN_API, { email }, "Could not request a reset link", () => setEmailSent(true))
}

export function resetPassword(password, confirmPassword, token, navigate) {
  return (dispatch) => {
    if (password !== confirmPassword) {
      toast.error("The passwords must match")
      return
    }
    return dispatch(submitRequest(
      RESETPASSWORD_API, { password, confirmPassword, token }, "Could not reset your password", (_data, dispatch) => {
        dispatch(clearSession())
        toast.success("Password reset. Sign in with your new password.")
        navigate("/login", { replace: true })
      },
    ))
  }
}
