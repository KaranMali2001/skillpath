import Hero from "./components/Hero"
import CoursesSection from "./components/CoursesSection"
import Footer from "./components/Footer"

export default function App() {
  return (
    <>
      <Hero />
      <div id="courses">
        <CoursesSection
          sectionTitle="Courses built to ship, not to sit in a tab"
          accentColor="#E6B450"
        />
      </div>
      <Footer />
    </>
  )
}
