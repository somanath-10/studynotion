import { useDispatch, useSelector } from "react-redux"
import { RiDeleteBin6Fill } from "react-icons/ri"
import { removeFromCart } from "../../../../slices/cartSlice"
import GetAvgRating from "../../../../utils/avgRating"
import RatingStars from "../../../common/RatingStars"

export default function RenderCartCourses() {
  const { cart } = useSelector((state) => state.cart)
  const { paymentLoading } = useSelector((state) => state.course)
  const dispatch = useDispatch()

  return (
    <div className="flex flex-1 flex-col divide-y divide-richblack-700">
      {cart.map((course) => {
        const rating = GetAvgRating(course.ratingAndreviews)
        return (
          <div key={course._id} className="flex flex-wrap items-start justify-between gap-4 py-4">
            <div className="flex flex-1 flex-col gap-4 xl:flex-row">
              <img src={course.thumbnail} alt="" className="h-[148px] w-[220px] rounded-lg object-cover" />
              <div className="space-y-1">
                <p className="text-lg font-medium text-richblack-5">{course.courseName}</p>
                {course.category?.name && <p className="text-sm text-richblack-300">{course.category.name}</p>}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-yellow-5">{rating}</span>
                  <RatingStars Review_Count={rating} />
                  <span className="text-sm text-richblack-400">{course.ratingAndreviews?.length ?? 0} ratings</span>
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <button type="button" disabled={paymentLoading} onClick={() => dispatch(removeFromCart(course._id))}
                className="flex items-center gap-1 rounded-md border border-richblack-600 bg-richblack-700 px-3 py-2 text-pink-200">
                <RiDeleteBin6Fill /> Remove
              </button>
              <p className="text-2xl font-medium text-yellow-100">₹{course.price}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
