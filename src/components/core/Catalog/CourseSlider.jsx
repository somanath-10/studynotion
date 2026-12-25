import React from 'react'
import {Swiper,SwiperSlide} from 'swiper/react'
import 'swiper/css'
import "swiper/css/free-mode"
import "swiper/css/pagination"
import "swiper/css/navigation"
import {Navigation} from 'swiper/modules'
import { Autoplay } from 'swiper/modules'



import CourseCard from './Course_card'

function CourseSlider({Courses}) {
  return (
    <>
        {
          

          Courses?.length ?(
            <Swiper
  loop={Courses.length > 2}
  slidesPerView={1}
  spaceBetween={24}
  modules={[Autoplay, Navigation]}
  className='mySwiper' 
  autoplay={{
    delay: 2800,
    disableOnInteraction: false,
  }}
  navigation={Courses.length > 1}
  breakpoints={{
    1024:{slidesPerView:2}
  }}
>
              {
                Courses.map((course)=>(
                
                  <SwiperSlide key={course._id}>
                    
                    <CourseCard course={course} Height={"h-[250px]"}/>
      
                  </SwiperSlide>
                ))
              }

            </Swiper>
          )
          :
          (
            <p className="text-xl text-richblack-5">No Course available in this catalog</p>
          )

          
          

        }

        </>

      )
    
  
}

export default CourseSlider
