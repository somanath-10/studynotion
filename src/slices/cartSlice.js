import { createSlice } from "@reduxjs/toolkit"
import { toast } from "react-hot-toast"
import { loadStoredValue } from "../utils/sessionStorage"

const stored = loadStoredValue("cart", [])
const cart = Array.isArray(stored) ? stored.filter((course) => typeof course?._id === "string" && Number.isFinite(Number(course.price))) : []
const totalPrice = (courses) => courses.reduce((amount, course) => amount + Math.round(Number(course.price) * 100), 0) / 100

const cartSlice = createSlice({
  name: "cart",
  initialState: { cart, totalItems: cart.length, total: totalPrice(cart) },
  reducers: {
    addCourse(state, { payload }) {
      state.cart.push(payload)
      state.totalItems = state.cart.length
      state.total = totalPrice(state.cart)
    },
    removeCourses(state, { payload }) {
      state.cart = state.cart.filter((course) => !payload.includes(course._id))
      state.totalItems = state.cart.length
      state.total = totalPrice(state.cart)
    },
    resetCart() {
      return { cart: [], totalItems: 0, total: 0 }
    },
  },
})

const { addCourse, removeCourses, resetCart } = cartSlice.actions
export { removeCourses, resetCart }

export function addToCart(course) {
  return (dispatch, getState) => {
    if (getState().cart.cart.some((item) => item._id === course._id)) {
      toast.error("Course already in the cart")
      return
    }
    const { _id, courseName, thumbnail, category, price, ratingAndreviews } = course
    dispatch(addCourse({ _id, courseName, thumbnail, category, price, ratingAndreviews }))
    toast.success("Course added to cart")
  }
}

export function removeFromCart(courseId) {
  return (dispatch) => {
    dispatch(removeCourses([courseId]))
    toast.success("Course removed from cart")
  }
}

export default cartSlice.reducer
