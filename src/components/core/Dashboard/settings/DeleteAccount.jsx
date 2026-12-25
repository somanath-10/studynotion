import { useState } from "react"
import { FiTrash2 } from "react-icons/fi"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"
import { deleteProfile } from "../../../../services/operations/SettingsAPI"
import Confirmationmodel from "../../../common/Confirmationmodel"


export default function DeleteAccount() {
  
  const { token } = useSelector((state) => state.auth)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleDeleteAccount() {
    if (deleting) return
    setDeleting(true)
    try {
      await dispatch(deleteProfile(token, navigate))
    } finally {
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <>
      <div className="my-10 flex flex-row gap-x-5 rounded-md border-[1px] border-pink-700 bg-pink-900 p-8 px-12">
       
        <div className="flex aspect-square h-14 w-14 items-center justify-center rounded-full bg-pink-700">
          <FiTrash2 className="text-3xl text-pink-200" />
        </div>
        <div className="flex flex-col space-y-2">
          <h2 className="text-lg font-semibold text-richblack-5"> Delete Account </h2>
          <div className="w-3/5 text-pink-25">
            <p>Deleting your account permanently removes your profile and access to enrolled courses.</p>
          </div>
          <button type="button" className="w-fit cursor-pointer italic text-pink-300" onClick={() => setConfirming(true)}>
            I want to delete my account.
          </button>
        </div>
     
      </div>
      {confirming && <Confirmationmodel modalData={{
        text1: "Delete your account?",
        text2: "This permanently removes your profile and course access.",
        btn1Text: deleting ? "Deleting…" : "Delete account",
        btn2Text: "Cancel",
        btn1Handler: handleDeleteAccount,
        btn2Handler: () => { if (!deleting) setConfirming(false) },
      }} />}
    </>
  

)}
