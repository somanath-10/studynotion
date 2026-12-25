import { useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { Link, useNavigate, useParams } from "react-router-dom"
import { resetPassword } from "../services/operations/authAPI"

export default function UpdatePassword() {
  const { token } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { loading } = useSelector((state) => state.auth)
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  function submit(event) {
    event.preventDefault()
    dispatch(resetPassword(password, confirmation, token, navigate))
  }

  return (
    <main className="grid min-h-[calc(100vh-3.5rem)] place-items-center">
      <div className="w-full max-w-[500px] p-6">
        <h1 className="text-3xl font-semibold text-richblack-5">Set a new password</h1>
        <form onSubmit={submit} className="mt-5 space-y-4 text-richblack-5">
          <label className="block">
            <span className="mb-1 block text-sm">New password</span>
            <input className="form-style w-full" type={showPassword ? "text" : "password"}
              value={password} onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password" minLength={8} required />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm">Confirm new password</span>
            <input className="form-style w-full" type={showPassword ? "text" : "password"}
              value={confirmation} onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="new-password" minLength={8} required />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} />
            Show passwords
          </label>
          <button disabled={loading} className="yellowButton w-full" type="submit">
            {loading ? "Resetting…" : "Reset password"}
          </button>
        </form>
        <div className="mt-6 flex justify-between text-sm text-richblack-25">
          <Link to="/login">Back to login</Link>
          <Link to="/forgot-password">Request a new link</Link>
        </div>
      </div>
    </main>
  )
}
