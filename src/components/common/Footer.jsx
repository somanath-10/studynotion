import { useSelector } from "react-redux"
import { Link } from "react-router-dom"
import Logo from "../../assets/Logo/Logo-Full-Light.png"

export default function Footer() {
  const { token } = useSelector((state) => state.auth)

  return (
    <footer className="mt-auto border-t border-richblack-700 bg-richblack-800 text-sm text-richblack-200">
      <div className="mx-auto flex w-11/12 max-w-maxContent flex-col items-start justify-between gap-6 py-8 sm:flex-row sm:items-center">
        <Link to="/" aria-label="StudyNotion home"><img src={Logo} alt="" width={160} height={42} /></Link>
        <nav className="flex flex-wrap gap-x-5 gap-y-3" aria-label="Footer navigation">
          <Link to="/about" className="hover:text-richblack-5">About</Link>
          <Link to="/contact" className="hover:text-richblack-5">Contact</Link>
          {token ? (
            <Link to="/dashboard/my-profile" className="hover:text-richblack-5">Dashboard</Link>
          ) : (
            <Link to="/signup" className="hover:text-richblack-5">Create an account</Link>
          )}
        </nav>
        <p>Made by Somanath Reddy</p>
      </div>
    </footer>
  )
}
