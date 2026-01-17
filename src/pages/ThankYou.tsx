import { Helmet } from "react-helmet-async";
import { CheckCircle, ArrowLeft, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const ThankYou = () => {
  return (
    <>
      <Helmet>
        <title>Thank You | Faculty of Engineering - STEMSphere</title>
        <meta name="description" content="Thank you for contacting STEMSphere Faculty of Engineering. We'll get back to you soon!" />
      </Helmet>

      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center space-y-8">
          {/* Success Icon */}
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-full bg-stem-teal/10 flex items-center justify-center">
              <CheckCircle className="w-12 h-12 text-stem-teal" />
            </div>
          </div>

          {/* Message */}
          <div className="space-y-4">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">
              Thank You!
            </h1>
            <p className="text-lg text-muted-foreground">
              Your message has been sent successfully. We appreciate you reaching out to the Faculty of Engineering.
            </p>
            <p className="text-muted-foreground">
              Our team will review your inquiry and get back to you as soon as possible.
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/">
              <Button className="gap-2 bg-stem-teal hover:bg-stem-teal/90 text-primary-foreground">
                <Home className="w-4 h-4" />
                Back to Home
              </Button>
            </Link>
            <a 
              href="/#contact"
              onClick={(e) => {
                e.preventDefault();
                window.location.href = "/#contact";
                setTimeout(() => {
                  const element = document.getElementById("contact");
                  element?.scrollIntoView({ behavior: 'smooth' });
                }, 100);
              }}
            >
              <Button variant="outline" className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                Send Another Message
              </Button>
            </a>
          </div>

          {/* Additional Info */}
          <p className="text-sm text-muted-foreground">
            Expected response time: 1-2 business days
          </p>
        </div>
      </div>
    </>
  );
};

export default ThankYou;
