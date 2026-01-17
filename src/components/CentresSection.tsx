import { Cog, Building2, Zap, Leaf, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
const centres = [
  {
    id: 1,
    name: "Mechanical & Manufacturing Engineering Centre",
    shortName: "Mechanical",
    description: "Master the art of designing, analyzing, and manufacturing mechanical systems. From robotics to automotive engineering.",
    icon: Cog,
    color: "mechanical",
    gradient: "gradient-mechanical",
    features: ["Robotics", "CAD/CAM", "Thermodynamics", "Materials Science"],
  },
  {
    id: 2,
    name: "Civil & Structural Engineering Centre",
    shortName: "Civil",
    description: "Build the infrastructure of tomorrow. Learn structural analysis, construction management, and sustainable design.",
    icon: Building2,
    color: "civil",
    gradient: "gradient-civil",
    features: ["Structural Design", "Geotechnics", "Construction", "Urban Planning"],
  },
  {
    id: 3,
    name: "Electrical & Electronics Engineering Centre",
    shortName: "Electrical",
    description: "Power the future with knowledge in circuits, power systems, electronics, and telecommunications.",
    icon: Zap,
    color: "electrical",
    gradient: "gradient-electrical",
    features: ["Power Systems", "Electronics", "Control Systems", "IoT"],
  },
  {
    id: 4,
    name: "Energy & Green Engineering Centre",
    shortName: "Energy",
    description: "Lead the sustainable revolution. Focus on renewable energy, environmental engineering, and green technologies.",
    icon: Leaf,
    color: "energy",
    gradient: "gradient-energy",
    features: ["Solar Energy", "Wind Power", "Sustainability", "Green Tech"],
  },
];

const CentresSection = () => {
  return (
    <section id="centres" className="py-20 lg:py-32 bg-background">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-16">
          <span className="inline-block px-4 py-2 bg-stem-purple/10 text-stem-purple rounded-full text-sm font-medium mb-4">
            Our Centres
          </span>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
            Four Pillars of <span className="text-stem-navy">Engineering Excellence</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Explore our specialized engineering centres, each designed to provide 
            world-class education and hands-on experience.
          </p>
        </div>

        {/* Centres Grid */}
        <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
          {centres.map((centre, index) => (
            <CentreCard key={centre.id} centre={centre} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
};

interface CentreCardProps {
  centre: typeof centres[0];
  index: number;
}

const CentreCard = ({ centre, index }: CentreCardProps) => {
  const Icon = centre.icon;
  const { toast } = useToast();

  const handleExplore = () => {
    toast({
      title: `${centre.shortName} Centre`,
      description: "Detailed centre pages coming soon! Check back for program info, courses, and faculty details.",
    });
  };
  
  const colorClasses = {
    mechanical: {
      bg: "bg-mechanical/10",
      text: "text-mechanical",
      border: "border-mechanical/20",
      iconBg: "bg-mechanical",
    },
    civil: {
      bg: "bg-civil/10",
      text: "text-civil",
      border: "border-civil/20",
      iconBg: "bg-civil",
    },
    electrical: {
      bg: "bg-electrical/10",
      text: "text-electrical",
      border: "border-electrical/20",
      iconBg: "bg-electrical",
    },
    energy: {
      bg: "bg-energy/10",
      text: "text-energy",
      border: "border-energy/20",
      iconBg: "bg-energy",
    },
  };

  const colors = colorClasses[centre.color as keyof typeof colorClasses];

  return (
    <div 
      className={`group relative p-6 lg:p-8 rounded-2xl bg-card border ${colors.border} card-hover overflow-hidden flex flex-col h-full`}
      style={{ animationDelay: `${index * 0.1}s` }}
    >
      {/* Background Gradient on Hover */}
      <div className={`absolute inset-0 ${centre.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-500`} />
      
      {/* Icon */}
      <div className={`relative w-14 h-14 rounded-xl ${colors.iconBg} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
        <Icon className="w-7 h-7 text-primary-foreground" />
      </div>

      {/* Content */}
      <div className="relative flex flex-col flex-1">
        <h3 className="text-xl lg:text-2xl font-bold text-foreground mb-3">
          {centre.shortName}
        </h3>
        <p className="text-sm text-muted-foreground font-medium mb-2">
          {centre.name}
        </p>
        <p className="text-muted-foreground mb-6">
          {centre.description}
        </p>

        {/* Features */}
        <div className="flex flex-wrap gap-2 mb-6 flex-1">
          {centre.features.map((feature) => (
            <span 
              key={feature}
              className={`px-3 py-1 rounded-full text-xs font-medium ${colors.bg} ${colors.text} h-fit`}
            >
              {feature}
            </span>
          ))}
        </div>

        {/* CTA */}
        <Button 
          variant="ghost" 
          className={`p-0 h-auto ${colors.text} hover:bg-transparent hover:text-foreground group/btn`}
          onClick={handleExplore}
        >
          Explore Centre
          <ArrowRight className="w-4 h-4 ml-2 group-hover/btn:translate-x-1 transition-transform" />
        </Button>
      </div>
    </div>
  );
};

export default CentresSection;
