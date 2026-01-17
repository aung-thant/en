import { Helmet } from "react-helmet-async";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import CentresSection from "@/components/CentresSection";
import GamesSection from "@/components/GamesSection";
import AboutSection from "@/components/AboutSection";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <>
      <Helmet>
        <title>Faculty of Engineering | STEMSphere</title>
        <meta 
          name="description" 
          content="Discover the Faculty of Engineering at STEMSphere. Explore our four specialized centres, interactive learning games, and world-class engineering education led by Dean Munich." 
        />
        <meta property="og:title" content="Faculty of Engineering | STEMSphere" />
        <meta property="og:description" content="Innovative engineering education through interactive games and hands-on learning. Four specialized centres for Mechanical, Civil, Electrical, and Energy Engineering." />
        <link rel="canonical" href="https://engineering.stemspheremm.com" />
      </Helmet>

      <div className="min-h-screen bg-background">
        <Navbar />
        <main>
          <HeroSection />
          <CentresSection />
          <GamesSection />
          <AboutSection />
          <ContactSection />
        </main>
        <Footer />
      </div>
    </>
  );
};

export default Index;
