import React, { useEffect, useState } from 'react'
import RenderSteps from '../Cart/AddCourse/RenderSteps'
import { useDispatch, useSelector } from 'react-redux'
import { useParams } from 'react-router-dom';
import { getFullDetailsOfCourse } from '../../../../services/operations/courseDetailsAPI';
import { resetCourseState, setCourse, setEditCourse } from '../../../../slices/courseSlice';
function EditCourse() {
    const dispatch = useDispatch();
    const {courseId} = useParams();
    const {token} = useSelector((state)=>state.auth)
    const {course} = useSelector((state)=>state.course);
    const [loadedId, setLoadedId] = useState(null);

    useEffect(()=>{
        let cancelled = false;
        const populateCourseDetails = async()=>{
            dispatch(resetCourseState());
            const result = await getFullDetailsOfCourse(courseId,token)
            if (cancelled) return;
            if(result?.courseDetails){
                dispatch(setEditCourse(true))
                dispatch(setCourse(result?.courseDetails))
            }
            setLoadedId(courseId);
        }
        populateCourseDetails();
        return () => { cancelled = true };
    },[courseId, dispatch, token])

    if(loadedId !== courseId) {
        return (
          <div className="grid flex-1 place-items-center">
            <div className="spinner"></div>
          </div>
        )
      }

  return (
    <div>
        <h1 className="mb-14 text-3xl font-medium text-richblack-5">
            Edit Course
        </h1>
        <div  className="mx-auto max-w-[600px]">
            {
                course?(<RenderSteps/>):(<p className="mt-14 text-center text-3xl font-semibold text-richblack-100">Course Not Found</p>)
            }
        </div>
    </div>
  )
}

export default EditCourse
