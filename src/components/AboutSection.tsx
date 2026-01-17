import { Award, Users, BookOpen, Globe } from "lucide-react";
import deanMunich from "@/assets/dean-munich.png";

const AboutSection = () => {
  return <section id="about" className="py-20 lg:py-32 bg-background relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 geometric-pattern opacity-50" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Content */}
          <div className="space-y-6">
            <span className="inline-block px-4 py-2 bg-stem-navy/10 text-stem-navy rounded-full text-sm font-medium">
              About Us
            </span>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground">
              Shaping the <span className="text-stem-purple">Engineers</span> of Tomorrow
            </h2>
            <p className="text-lg text-muted-foreground">
              The Faculty of Engineering at STEMSphere is dedicated to providing 
              world-class engineering education through innovative teaching methods, 
              hands-on learning experiences, and interactive technologies.
            </p>
            <p className="text-muted-foreground">
              Under the leadership of Dean Munich, our faculty combines traditional 
              engineering principles with cutting-edge technology to prepare students 
              for the challenges of the modern world.
            </p>

            {/* Features List */}
            <div className="grid sm:grid-cols-2 gap-6 pt-4">
              <FeatureItem icon={<Award className="w-5 h-5" />} title="Excellence in Education" description="Accredited programs with industry recognition" color="purple" />
              <FeatureItem icon={<Users className="w-5 h-5" />} title="Expert Faculty" description="Learn from industry professionals" color="coral" />
              <FeatureItem icon={<BookOpen className="w-5 h-5" />} title="Innovative Learning" description="Interactive games and simulations" color="teal" />
              <FeatureItem icon={<Globe className="w-5 h-5" />} title="Global Network" description="Connected to international engineering community" color="yellow" />
            </div>
          </div>

          {/* Dean Intro Card - Simplified */}
          <div className="relative">
            <div className="bg-card border border-border rounded-2xl p-8 shadow-lg">
              <div className="flex items-center gap-6 mb-6">
                <img 
                  src={deanMunich} 
                  alt="Dean Munich" 
                  className="w-20 h-20 rounded-full object-cover border-2 border-stem-teal"
                />
                <div>
                  <h3 className="text-2xl font-bold text-foreground">Munich</h3>
                  <p className="text-muted-foreground">Dean of Engineering</p>
                </div>
              </div>
              <p className="text-muted-foreground leading-relaxed">I am passionate about learning, creative problem-solving, and innovation, with interests in reading, writing, and music that inspire my thinking. I aspire to lead an innovative engineering-driven startup, applying strong leadership, strategic planning, and teamwork skills to develop practical solutions and create meaningful impact. I am committed to continuous growth and embracing new challenges in both engineering and leadership.</p>
            </div>
          </div>
        </div>
      </div>
    </section>;
};
interface FeatureItemProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: "purple" | "coral" | "teal" | "yellow";
}
const FeatureItem = ({
  icon,
  title,
  description,
  color
}: FeatureItemProps) => {
  const colorClasses = {
    purple: "bg-stem-purple/10 text-stem-purple",
    coral: "bg-stem-coral/10 text-stem-coral",
    teal: "bg-stem-teal/10 text-stem-teal",
    yellow: "bg-stem-yellow/10 text-stem-yellow",
  };

  return <div className="flex gap-3">
      <div className={`flex-shrink-0 w-10 h-10 rounded-lg ${colorClasses[color]} flex items-center justify-center`}>
        {icon}
      </div>
      <div>
        <h4 className="font-semibold text-foreground">{title}</h4>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>;
};
export default AboutSection;