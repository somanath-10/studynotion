import { useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { Link, useNavigate } from "react-router-dom"
import { logout } from "../../services/operations/authAPI"
import Confirmationmodel from "../common/Confirmationmodel"

export function ProfileDropDown() {
  const { user } = useSelector((state) => state.profile)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)

  return (
    <>
      <div className="flex items-center gap-3">
        <button type="button" className="blackButton" onClick={() => setConfirming(true)}>Logout</button>
        <Link className="yellowButton" to="/dashboard/my-profile">Dashboard</Link>
        {user?.image && <Link aria-label="My profile" to="/dashboard/my-profile">
          <img src={user.image} alt="" className="aspect-square w-[30px] rounded-full object-cover" />
        </Link>}
      </div>
      {confirming && <Confirmationmodel modalData={{
        text1: "Log out of StudyNotion?",
        btn1Text: "Logout",
        btn2Text: "Cancel",
        btn1Handler: () => dispatch(logout(navigate)),
        btn2Handler: () => setConfirming(false),
      }} />}
    </>
  )
}
