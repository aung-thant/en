import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X, Gamepad2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/stemsphere-logo.png";

const Navbar = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const navLinks = [
    { name: "Home", href: "/" },
    { name: "Centres", href: "#centres" },
    { name: "Games", href: "#games" },
    { name: "About", href: "#about" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-card/80 backdrop-blur-lg border-b border-border">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <img src={logo} alt="STEMSphere" className="h-10 w-10 rounded-full object-cover" />
            <div className="flex flex-col">
              <span className="font-bold text-lg text-foreground leading-tight">STEMSphere</span>
              <span className="text-xs text-stem-teal font-medium italic leading-tight">Engineering</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="text-sm font-medium text-foreground/80 hover:text-primary transition-colors relative after:absolute after:bottom-0 after:left-0 after:w-0 after:h-0.5 after:bg-primary after:transition-all hover:after:w-full"
              >
                {link.name}
              </a>
            ))}
          </div>

          {/* CTA Button */}
          <div className="hidden md:flex items-center gap-4">
            <a href="https://stemspheremm.com" target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm" className="border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground">
                Main Website
              </Button>
            </a>
            <Button 
              size="sm" 
              className="bg-stem-teal hover:bg-stem-teal/90 text-primary-foreground gap-2"
              onClick={() => document.getElementById('games')?.scrollIntoView({ behavior: 'smooth' })}
            >
              <Gamepad2 className="w-4 h-4" />
              Play Games
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden p-2 text-foreground"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <div className="md:hidden py-4 border-t border-border animate-fade-in">
            <div className="flex flex-col gap-4">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className="text-foreground/80 hover:text-primary transition-colors py-2"
                >
                  {link.name}
                </a>
              ))}
              <div className="flex flex-col gap-2 pt-4 border-t border-border">
                <a href="https://stemspheremm.com" target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" className="w-full border-primary/30 text-primary">
                    Main Website
                  </Button>
                </a>
                <Button 
                  className="w-full bg-stem-teal hover:bg-stem-teal/90 gap-2"
                  onClick={() => {
                    setIsOpen(false);
                    document.getElementById('games')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <Gamepad2 className="w-4 h-4" />
                  Play Games
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
