import { ArrowRight, Gamepad2, Users, BookOpen, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";

const HeroSection = () => {
  return (
    <section className="relative min-h-screen pt-20 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 gradient-hero opacity-5" />
      <div className="absolute inset-0 geometric-pattern" />
      

      <div className="container mx-auto px-4 py-20 lg:py-32 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Content */}
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-stem-purple/10 rounded-full border border-stem-purple/20 opacity-0 animate-fade-in">
              <span className="w-2 h-2 bg-stem-teal rounded-full animate-pulse" />
              <span className="text-sm font-medium text-stem-purple">Welcome to Engineering Excellence</span>
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold leading-tight opacity-0 animate-fade-in-delay-1">
              <span className="text-foreground">Faculty of</span>
              <br />
              <span className="text-stem-purple">Engineering</span>
            </h1>

            <p className="text-lg text-muted-foreground max-w-lg opacity-0 animate-fade-in-delay-2">
              Discover the future of engineering education at STEMSphere. 
              Innovate, create, and learn through interactive experiences and hands-on projects.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap gap-4 opacity-0 animate-fade-in-delay-4">
              <Button 
                size="lg" 
                className="bg-primary hover:bg-primary/90 gap-2 group"
                onClick={() => document.getElementById('centres')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Explore Centres
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="border-stem-teal text-stem-teal hover:bg-stem-teal hover:text-primary-foreground gap-2"
                onClick={() => document.getElementById('games')?.scrollIntoView({ behavior: 'smooth' })}
              >
                <Gamepad2 className="w-5 h-5" />
                Play & Learn
              </Button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4 lg:gap-6">
            <StatCard 
              icon={<Users className="w-6 h-6" />}
              value="4"
              label="Core Centres"
              color="purple"
              delay="1"
            />
            <StatCard 
              icon={<Gamepad2 className="w-6 h-6" />}
              value="12"
              label="Interactive Games"
              color="teal"
              delay="2"
            />
            <StatCard 
              icon={<BookOpen className="w-6 h-6" />}
              value="100%"
              label="Hands-on Learning"
              color="coral"
              delay="3"
            />
            <StatCard 
              icon={<Trophy className="w-6 h-6" />}
              value="∞"
              label="Engineers"
              color="yellow"
              delay="4"
            />
          </div>
        </div>
      </div>

      {/* Wave Divider */}
      <div className="absolute bottom-0 left-0 right-0">
        <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path 
            d="M0 120L60 110C120 100 240 80 360 70C480 60 600 60 720 65C840 70 960 80 1080 85C1200 90 1320 90 1380 90L1440 90V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z" 
            className="fill-background"
          />
        </svg>
      </div>
    </section>
  );
};

interface StatCardProps {
  icon: React.ReactNode;
  value: string;
  label: string;
  color: "purple" | "teal" | "coral" | "yellow";
  delay: string;
}

const StatCard = ({ icon, value, label, color, delay }: StatCardProps) => {
  const colorClasses = {
    purple: "bg-stem-purple/10 text-stem-purple border-stem-purple/20",
    teal: "bg-stem-teal/10 text-stem-teal border-stem-teal/20",
    coral: "bg-stem-coral/10 text-stem-coral border-stem-coral/20",
    yellow: "bg-stem-yellow/10 text-stem-yellow border-stem-yellow/20",
  };

  const iconBgClasses = {
    purple: "bg-stem-purple text-primary-foreground",
    teal: "bg-stem-teal text-primary-foreground",
    coral: "bg-stem-coral text-primary-foreground",
    yellow: "bg-stem-yellow text-primary-foreground",
  };

  return (
    <div 
      className={`p-6 rounded-2xl border ${colorClasses[color]} card-hover opacity-0`}
      style={{ animation: `fade-in 0.6s ease-out ${Number(delay) * 0.15}s forwards` }}
    >
      <div className={`w-12 h-12 rounded-xl ${iconBgClasses[color]} flex items-center justify-center mb-4`}>
        {icon}
      </div>
      <p className="text-3xl font-bold text-foreground">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
};

export default HeroSection;
