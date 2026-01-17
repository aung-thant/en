import { Facebook, Twitter, Linkedin, Instagram } from "lucide-react";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import logo from "@/assets/stemsphere-logo.png";

const Footer = () => {
  const { toast } = useToast();
  const currentYear = new Date().getFullYear();
  const handleLinkClick = (e: React.MouseEvent, linkName: string, href: string) => {
    if (href.startsWith("http")) {
      e.preventDefault();
      window.open(href, "_blank", "noopener,noreferrer");
    } else if (href === "#" || (!href.startsWith("http") && !href.startsWith("#"))) {
      e.preventDefault();
      toast({
        title: linkName,
        description: "This page is coming soon!",
      });
    } else if (href.startsWith("#") && href !== "#") {
      e.preventDefault();
      const element = document.getElementById(href.substring(1));
      element?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSocialClick = (label: string) => {
    toast({
      title: label,
      description: `Follow us on ${label}! Social links coming soon.`,
    });
  };

  const footerLinks = {
    centres: [
      { name: "Mechanical & Manufacturing", href: "#" },
      { name: "Civil & Structural", href: "#" },
      { name: "Electrical & Electronics", href: "#" },
      { name: "Energy & Green", href: "#" },
    ],
    resources: [
      { name: "Games Portal", href: "#games" },
      { name: "Research Papers", href: "https://papers.stemspheremm.com" },
      { name: "Opportunities", href: "https://opportunities.stemspheremm.com" },
      { name: "Forum", href: "#" },
    ],
    about: [
      { name: "About Faculty", href: "#about" },
      { name: "Dean's Office", href: "mailto:zinlynnthant.munich@gmail.com" },
      { name: "News & Events", href: "#" },
      { name: "Contact Us", href: "#contact" },
    ],
  };

  const socialLinks = [
    { icon: Facebook, href: "#", label: "Facebook" },
    { icon: Twitter, href: "#", label: "Twitter" },
    { icon: Linkedin, href: "#", label: "LinkedIn" },
    { icon: Instagram, href: "#", label: "Instagram" },
  ];

  return (
    <footer className="bg-[#044dab] text-white">
      {/* Main Footer */}
      <div className="container mx-auto px-4 py-12 lg:py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link to="/" className="flex items-center gap-3 mb-6">
              <img src={logo} alt="STEMSphere" className="h-12 w-12 rounded-full object-cover bg-white p-1" />
              <div className="flex flex-col">
                <p className="font-bold text-xl text-white">STEMSphere</p>
                <p className="text-xs text-stem-teal italic">Faculty of Engineering</p>
              </div>
            </Link>
            <p className="text-white/80 mb-6 max-w-sm">
              Empowering future engineers through innovative education, 
              interactive learning, and hands-on experience.
            </p>
            {/* Social Links */}
            <div className="flex gap-3">
              {socialLinks.map((social) => (
                <button
                  key={social.label}
                  onClick={() => handleSocialClick(social.label)}
                  aria-label={social.label}
                  className="group w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center hover:bg-stem-purple hover:scale-110 hover:shadow-lg hover:shadow-stem-purple/30 active:scale-95 transition-all duration-200"
                >
                  <social.icon className="w-5 h-5 group-hover:animate-pulse" />
                </button>
              ))}
            </div>
          </div>

          {/* Centres */}
          <div>
            <h4 className="font-semibold text-white mb-4">Our Centres</h4>
            <ul className="space-y-3">
              {footerLinks.centres.map((link) => (
                <li key={link.name}>
                  <button 
                    onClick={(e) => handleLinkClick(e, link.name, link.href)}
                    className="text-white/70 hover:text-stem-teal transition-colors text-sm text-left"
                  >
                    {link.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="font-semibold text-white mb-4">Resources</h4>
            <ul className="space-y-3">
              {footerLinks.resources.map((link) => (
                <li key={link.name}>
                  <button 
                    onClick={(e) => handleLinkClick(e, link.name, link.href)}
                    className="text-white/70 hover:text-stem-teal transition-colors text-sm text-left"
                  >
                    {link.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* About */}
          <div>
            <h4 className="font-semibold text-white mb-4">About</h4>
            <ul className="space-y-3">
              {footerLinks.about.map((link) => (
                <li key={link.name}>
                  <button 
                    onClick={(e) => handleLinkClick(e, link.name, link.href)}
                    className="text-white/70 hover:text-stem-teal transition-colors text-sm text-left"
                  >
                    {link.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-white/70">
              © {currentYear} STEMSphere Faculty of Engineering. All rights reserved.
            </p>
            <div className="flex gap-6">
              <button onClick={(e) => handleLinkClick(e, "Privacy Policy", "#")} className="text-sm text-white/70 hover:text-stem-teal transition-colors">
                Privacy Policy
              </button>
              <button onClick={(e) => handleLinkClick(e, "Terms of Service", "#")} className="text-sm text-white/70 hover:text-stem-teal transition-colors">
                Terms of Service
              </button>
              <a 
                href="https://stemspheremm.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-sm text-stem-teal hover:text-stem-purple transition-colors"
              >
                Main Website →
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;