import { Mail, Phone, MapPin, ExternalLink, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
const ContactSection = () => {
  const { toast } = useToast();

  const handleQuickLink = (link: string) => {
    toast({
      title: link,
      description: `The ${link} page is coming soon!`,
    });
  };

  return (
    <section id="contact" className="py-20 lg:py-32 bg-muted">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-16">
          <span className="inline-block px-4 py-2 bg-stem-coral/10 text-stem-coral rounded-full text-sm font-medium mb-4">
            Get in Touch
          </span>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
            Contact <span className="text-stem-coral">Us</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Have questions about our engineering programs or games? 
            We'd love to hear from you!
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Contact Form */}
          <div className="bg-card p-8 rounded-2xl border border-border">
            <h3 className="text-xl font-bold text-foreground mb-6">Send us a Message</h3>
            <form 
              action="https://formsubmit.co/info.thestemsphere@gmail.com"
              method="POST"
              className="space-y-6"
            >
              <input type="hidden" name="_captcha" value="false" />
              <input type="hidden" name="_next" value={`${window.location.origin}/contact/thank-you`} />
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">First Name</label>
                  <Input 
                    name="FirstName"
                    placeholder="John" 
                    className="bg-background" 
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Last Name</label>
                  <Input 
                    name="LastName"
                    placeholder="Doe" 
                    className="bg-background" 
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Email</label>
                <Input 
                  type="email" 
                  name="Email"
                  placeholder="john@example.com" 
                  className="bg-background" 
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Subject</label>
                <Input 
                  name="Subject"
                  placeholder="How can we help?" 
                  className="bg-background" 
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Message</label>
                <Textarea 
                  name="Message"
                  placeholder="Tell us more about your inquiry..." 
                  className="bg-background min-h-[120px]" 
                  required
                />
              </div>
              <Button type="submit" className="w-full bg-primary hover:bg-primary/90 gap-2">
                <Send className="w-4 h-4" />
                Send Message
              </Button>
            </form>
          </div>

          {/* Contact Info */}
          <div className="space-y-8">
            {/* Info Cards */}
            <div className="grid sm:grid-cols-2 gap-4">
              <ContactCard 
                icon={<Mail className="w-5 h-5" />}
                title="Email Us"
                value="engineering@stemspheremm.com"
                color="purple"
              />
              <ContactCard 
                icon={<Phone className="w-5 h-5" />}
                title="Call Us"
                value="Coming Soon"
                color="teal"
              />
            </div>

            <ContactCard 
              icon={<MapPin className="w-5 h-5" />}
              title="Visit Us"
              value="STEMSphere Campus, Engineering Building"
              color="coral"
              fullWidth
            />

            {/* Main Website Link */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-stem-navy to-stem-teal text-primary-foreground">
              <h3 className="text-lg font-bold mb-2">Visit Our Main Website</h3>
              <p className="text-primary-foreground/80 mb-4">
                Explore all STEMSphere programs and opportunities
              </p>
              <a 
                href="https://stemspheremm.com" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <Button variant="secondary" className="gap-2 bg-primary-foreground/20 text-primary-foreground hover:bg-primary-foreground/30 border-0">
                  stemspheremm.com
                  <ExternalLink className="w-4 h-4" />
                </Button>
              </a>
            </div>

            {/* Quick Links */}
            <div className="p-6 rounded-2xl bg-card border border-border">
              <h3 className="font-bold text-foreground mb-4">Quick Links</h3>
              <div className="grid grid-cols-2 gap-3">
                {["Admissions", "Programs", "Club", "Career"].map((link) => (
                  <button 
                    key={link}
                    onClick={() => handleQuickLink(link)}
                    className="text-left text-muted-foreground hover:text-primary transition-colors text-sm"
                  >
                    → {link}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

interface ContactCardProps {
  icon: React.ReactNode;
  title: string;
  value: string;
  color: "purple" | "teal" | "coral";
  fullWidth?: boolean;
}

const ContactCard = ({ icon, title, value, color, fullWidth }: ContactCardProps) => {
  const colorClasses = {
    purple: "bg-stem-purple/10 text-stem-purple",
    teal: "bg-stem-teal/10 text-stem-teal",
    coral: "bg-stem-coral/10 text-stem-coral",
  };

  return (
    <div className={`p-5 rounded-xl bg-card border border-border ${fullWidth ? '' : ''}`}>
      <div className={`w-10 h-10 rounded-lg ${colorClasses[color]} flex items-center justify-center mb-3`}>
        {icon}
      </div>
      <p className="text-sm text-muted-foreground mb-1">{title}</p>
      <p className="font-semibold text-foreground">{value}</p>
    </div>
  );
};

export default ContactSection;