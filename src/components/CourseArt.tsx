/** Header of a course card: a photo of the course's own subject on a screen (public/cours/<slug>/entete.webp). */
export default function CourseArt({ slug }: { slug: string }) {
  return (
    <img
      src={`/cours/${slug}/entete.webp`}
      width={1552}
      height={337}
      alt=""
      className="block h-auto w-full border-b border-black/8"
    />
  );
}
