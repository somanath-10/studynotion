import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import Footer from "../components/common/Footer"
import CourseSlider from "../components/core/Catalog/CourseSlider"
import CourseCard from "../components/core/Catalog/Course_card"
import { apiConnector } from "../services/apiconnector"
import { categories } from "../services/apis"
import { getCatalogaPageData } from "../services/operations/pageAndComponentData"
import { categorySlug } from "../utils/categorySlug"

export default function Catalog() {
  const { catalogName } = useParams()
  const [result, setResult] = useState(null)
  const [sort, setSort] = useState("popular")

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const response = await apiConnector("GET", categories.CATEGORIES_API)
        const category = response.data.data.find((entry) => categorySlug(entry.name) === catalogName)
        if (!category) throw new Error("Category not found")
        const { data } = await getCatalogaPageData(category._id)
        if (!cancelled) setResult({ catalogName, data })
      } catch (error) {
        if (!cancelled) {
          setResult({ catalogName, error: error.response?.data?.message || error.message || "Could not load the catalog" })
        }
      }
    }
    load()
    return () => { cancelled = true }
  }, [catalogName])

  if (result?.catalogName !== catalogName) {
    return <div className="spinner mx-auto mt-12" role="status" aria-label="Loading catalog" />
  }
  if (result.error) return <p className="mt-12 text-center text-richblack-5" role="alert">{result.error}</p>

  const { selectedCategory, differentCategory, mostSellingCourses } = result.data
  const courses = sort === "popular"
    ? [...selectedCategory.course].sort((a, b) => (b.enrollmentCount ?? 0) - (a.enrollmentCount ?? 0))
    : selectedCategory.course

  return (
    <>
      <header className="bg-richblack-800 px-4 text-richblack-25">
        <div className="mx-auto flex min-h-[260px] w-11/12 max-w-maxContent flex-col justify-center gap-4">
          <p className="text-sm text-richblack-300">Catalog / <span className="text-yellow-25">{selectedCategory.name}</span></p>
          <h1 className="text-3xl text-richblack-5">{selectedCategory.name}</h1>
          <p className="max-w-[870px] text-richblack-200">{selectedCategory.description}</p>
        </div>
      </header>
      <main className="mx-auto w-11/12 max-w-maxContent text-richblack-25">
        <section className="py-10">
          <h2 className="section_heading">Courses in {selectedCategory.name}</h2>
          {courses.length ? (
            <>
              <div className="my-4 flex gap-4 border-b border-richblack-600 text-sm">
                <button type="button" aria-pressed={sort === "popular"} onClick={() => setSort("popular")} className="pb-2 aria-pressed:text-yellow-25">Most popular</button>
                <button type="button" aria-pressed={sort === "new"} onClick={() => setSort("new")} className="pb-2 aria-pressed:text-yellow-25">New</button>
              </div>
              <CourseSlider Courses={courses} />
            </>
          ) : <p className="mt-4 text-richblack-200">There are no published courses in this category yet.</p>}
        </section>
        {differentCategory?.course.length > 0 && (
          <section className="py-10">
            <h2 className="section_heading mb-6">Top courses in {differentCategory.name}</h2>
            <CourseSlider Courses={differentCategory.course} />
          </section>
        )}
        {mostSellingCourses.length > 0 && (
          <section className="py-10">
            <h2 className="section_heading mb-6">Frequently bought</h2>
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
              {mostSellingCourses.slice(0, 4).map((course) => <CourseCard key={course._id} course={course} Height="h-[400px]" />)}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  )
}
