import React, { useEffect, useState } from 'react'
import { useSelector } from "react-redux"

function RequirmentField({name,label,register,errors,setValue}) {

    const { course, editCourse } = useSelector((state) => state.course)
    const [requirement, setRequirement] = useState("")
    const [requirementsList, setRequirementsList] = useState(() => editCourse ? course.instructions ?? [] : [])

        useEffect(()=>{
            register(name)
        },[name, register])
        useEffect(() => {
            setValue(name, requirementsList)
          }, [requirementsList, name, setValue])
        
          const handleAddRequirement = () => {
            if (requirement.trim()) {
              setRequirementsList([...requirementsList, requirement.trim()])
              setRequirement("")
            }
          }
        
          const handleRemoveRequirement = (index) => {
            const updatedRequirements = [...requirementsList]
            updatedRequirements.splice(index, 1)
            setRequirementsList(updatedRequirements)
          }
  return (
    <div className="flex flex-col space-y-2">
     
    <label className="text-sm text-richblack-5" htmlFor={name}> {label} <sup className="text-pink-200">*</sup> </label>
    <div className="flex flex-col items-start space-y-2">
      <input  type="text" id={name} value={requirement} onChange={(e) => setRequirement(e.target.value)} className="form-style w-full" />
      <button  type="button" onClick={handleAddRequirement} className="font-semibold text-yellow-50" >
        Add
      </button>
    </div>
    
    {requirementsList.length > 0 && (
      <ul className="mt-2 list-inside list-disc">
        {requirementsList.map((requirement, index) => (
          <li key={index} className="flex items-center text-richblack-5">
            <span>{requirement}</span>
            <button type="button" className="ml-2 text-xs text-pure-greys-300 " onClick={() => handleRemoveRequirement(index)} >
              clear
            </button>
          </li>
        ))}
      </ul>
    )}
  
    {errors[name] && (<span className="ml-2 text-xs tracking-wide text-pink-200"> {label} is required </span> )}

  </div>
  )
}

export default RequirmentField
