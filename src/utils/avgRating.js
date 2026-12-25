export default function GetAvgRating(reviews = []) {
  const ratings = (reviews ?? []).map((review) => review?.rating).filter(Number.isFinite)
  if (!ratings.length) return 0
  return Math.round(ratings.reduce((total, rating) => total + rating, 0) * 10 / ratings.length) / 10
}
