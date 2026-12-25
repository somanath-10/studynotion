import { useEffect, useState } from "react";
import { BiInfoCircle } from "react-icons/bi";
import { HiOutlineGlobeAlt } from "react-icons/hi";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import Confirmationmodel from "../components/common/Confirmationmodel";
import Footer from "../components/common/Footer";
import RatingStars from "../components/common/RatingStars";
import CourseAccordionBar from "../components/core/Course/CourseAccordionBar";
import CourseDetailsCard from "../components/core/Course/CourseDetailsCard";
import { formatDate } from "../services/formatDate";
import { fetchCourseDetails } from "../services/operations/courseDetailsAPI";
import { buyCourse } from "../services/operations/studentFeaturesAPI";
import { addToCart } from "../slices/cartSlice";
import GetAvgRating from "../utils/avgRating";
import { ACCOUNT_TYPE } from "../utils/constants";

export default function CourseDetails() {
  const { courseId } = useParams();
  const { user } = useSelector((state) => state.profile);
  const { token } = useSelector((state) => state.auth);
  const { paymentLoading } = useSelector((state) => state.course);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [result, setResult] = useState(null);
  const [confirmationModal, setConfirmationModal] = useState(null);
  const [openSections, setOpenSections] = useState([]);

  useEffect(() => {
    let cancelled = false;
    setOpenSections([]);
    fetchCourseDetails(courseId)
      .then((data) => {
        if (!cancelled) setResult({ courseId, data: data.data });
      })
      .catch((error) => {
        if (!cancelled) {
          setResult({ courseId, error: error.response?.data?.message || "Could not load the course" });
        }
      });
    return () => { cancelled = true; };
  }, [courseId]);

  if (result?.courseId !== courseId) {
    return <div className="grid min-h-[calc(100vh-3.5rem)] place-items-center"><div className="spinner" role="status" aria-label="Loading course" /></div>;
  }
  if (result.error) {
    return <p role="alert" className="mt-12 text-center text-richblack-5">{result.error}</p>;
  }

  const { courseDetails: course, totalDuration } = result.data;
  const {
    courseName, courseDescription, thumbnail, price, whatYouWillLearn,
    courseContent, ratingAndreviews, instructor, enrollmentCount, studentsEnrolled, createdAt,
  } = course;
  const average = GetAvgRating(ratingAndreviews);
  const lectureCount = courseContent.reduce((count, section) => count + section.subSection.length, 0);
  const instructorName = instructor ? `${instructor.firstName} ${instructor.lastName}` : "Former instructor";
  const enrolled = Boolean(token && user && (user.courses?.includes(courseId) || studentsEnrolled?.includes(user._id)));
  const canPurchase = !token || user?.accountType === ACCOUNT_TYPE.STUDENT;

  function requireLogin(action) {
    if (token) return action();
    setConfirmationModal({
      text1: "Sign in to continue",
      text2: "Sign in to purchase courses or add them to your cart.",
      btn1Text: "Login",
      btn2Text: "Cancel",
      btn1Handler: () => navigate("/login"),
      btn2Handler: () => setConfirmationModal(null),
    });
  }

  const purchaseActions = enrolled ? (
    <Link className="yellowButton text-center" to="/dashboard/enrolled-courses">Go to enrolled courses</Link>
  ) : canPurchase && (
    <>
      <button className="yellowButton" disabled={paymentLoading}
        onClick={() => requireLogin(() => buyCourse(token, [courseId], user, navigate, dispatch))}>
        {paymentLoading ? "Checkout in progress…" : "Buy now"}
      </button>
      <button className="blackButton" disabled={paymentLoading} onClick={() => requireLogin(() => dispatch(addToCart(course)))}>
        Add to cart
      </button>
    </>
  );

  function toggleSection(id) {
    setOpenSections((sections) => sections.includes(id) ? sections.filter((section) => section !== id) : [...sections, id]);
  }

  return (
    <>
      <div className="w-full bg-richblack-800">
        <div className="mx-auto grid w-11/12 max-w-maxContent gap-8 py-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-5 text-lg text-richblack-5">
            <img src={thumbnail} alt={courseName} className="max-h-72 w-full rounded-lg object-cover lg:hidden" />
            <h1 className="text-4xl font-bold sm:text-[42px]">{courseName}</h1>
            <p className="text-richblack-200">{courseDescription}</p>
            <div className="flex flex-wrap items-center gap-2 text-base">
              <span className="text-yellow-25">{average}</span>
              <RatingStars Review_Count={average} Star_Size={24} />
              <span>{ratingAndreviews.length} reviews</span>
              <span>{enrollmentCount ?? studentsEnrolled?.length ?? 0} students enrolled</span>
            </div>
            <p>Created by {instructorName}</p>
            <div className="flex flex-wrap gap-5">
              <p className="flex items-center gap-2"><BiInfoCircle /> Created {formatDate(createdAt)}</p>
              <p className="flex items-center gap-2"><HiOutlineGlobeAlt /> English</p>
            </div>
            <div className="flex flex-col gap-3 border-y border-richblack-500 py-4 lg:hidden">
              <p className="text-3xl font-semibold">₹{price}</p>
              {purchaseActions}
            </div>
          </div>
          <div className="hidden lg:block"><CourseDetailsCard course={course} purchaseActions={purchaseActions} /></div>
        </div>
      </div>
      <main className="mx-auto w-11/12 max-w-maxContent text-richblack-5">
        <div className="max-w-[830px]">
          <div className="my-8 border border-richblack-600 p-8">
            <h2 className="text-3xl font-semibold">What you'll learn</h2>
            <p className="mt-5">{whatYouWillLearn}</p>
          </div>
          <div className="flex flex-col gap-3">
            <h2 className="text-[28px] font-semibold">Course content</h2>
            <div className="flex flex-wrap justify-between gap-2">
              <span>{courseContent.length} sections · {lectureCount} lectures · {totalDuration} total</span>
              <button onClick={() => setOpenSections([])}>Collapse all sections</button>
            </div>
            <div className="py-4">
              {courseContent.map((section) => (
                <CourseAccordionBar key={section._id} course={section} isActive={openSections} handleActive={toggleSection} />
              ))}
            </div>
          </div>
          <div className="mb-12 py-4">
            <h2 className="text-[28px] font-semibold">Author</h2>
            <div className="flex items-center gap-4 py-4">
              {instructor?.image && <img src={instructor.image} alt="" className="h-14 w-14 rounded-full object-cover" />}
              <p className="text-lg">{instructorName}</p>
            </div>
            <p className="text-richblack-50">{instructor?.additionalDetails?.about}</p>
          </div>
        </div>
      </main>
      <Footer />
      {confirmationModal && <Confirmationmodel modalData={confirmationModal} />}
    </>
  );
}
