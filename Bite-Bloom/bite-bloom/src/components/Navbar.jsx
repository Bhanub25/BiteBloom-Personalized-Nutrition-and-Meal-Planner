import { Link, useNavigate, useLocation } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const scrollToSection = (id) => {
    if (location.pathname !== "/") {
      navigate("/");
      setTimeout(() => {
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView({ behavior: "smooth" });
        }
      }, 150);
    } else {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <nav className="sticky top-0 z-50 flex items-center justify-between px-6 md:px-12 py-4 bg-black/70 backdrop-blur-lg border-b border-orange-500/10 text-white shadow-xl">
      {/* Logo */}
      <div 
        onClick={() => scrollToSection("home")}
        className="flex items-center gap-3 text-2xl font-extrabold cursor-pointer group select-none"
      >
        <div className="bg-gradient-to-br from-orange-400 to-red-600 w-10 h-10 rounded-full flex items-center justify-center text-xl shadow-lg shadow-orange-500/20 group-hover:scale-105 transition-transform duration-300">
          🍃
        </div>
        <span className="tracking-tight">
          BITE <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-500">BLOOM</span>
        </span>
      </div>

      {/* Navigation Links */}
      <ul className="hidden md:flex items-center gap-8 text-gray-300 font-semibold text-sm">
        <li>
          <button
            onClick={() => scrollToSection("home")}
            className="hover:text-orange-400 transition duration-300 bg-transparent border-none outline-none cursor-pointer tracking-wide"
          >
            Home
          </button>
        </li>

        <li>
          <button
            onClick={() => scrollToSection("features")}
            className="hover:text-orange-400 transition duration-300 bg-transparent border-none outline-none cursor-pointer tracking-wide"
          >
            Features
          </button>
        </li>

        <li>
          <button
            onClick={() => scrollToSection("plans")}
            className="hover:text-orange-400 transition duration-300 bg-transparent border-none outline-none cursor-pointer tracking-wide"
          >
            Diet Plans
          </button>
        </li>

        <li>
          <button
            onClick={() => scrollToSection("dieticians")}
            className="hover:text-orange-400 transition duration-300 bg-transparent border-none outline-none cursor-pointer tracking-wide"
          >
            Dieticians
          </button>
        </li>

        <li>
          <button
            onClick={() => scrollToSection("articles")}
            className="hover:text-orange-400 transition duration-300 bg-transparent border-none outline-none cursor-pointer tracking-wide"
          >
            Articles
          </button>
        </li>

        <li>
          <button
            onClick={() => scrollToSection("contact")}
            className="hover:text-orange-400 transition duration-300 bg-transparent border-none outline-none cursor-pointer tracking-wide"
          >
            Contact
          </button>
        </li>
      </ul>

      {/* Login Button */}
      <Link
        to="/login"
        className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 px-6 py-2.5 rounded-full transition duration-300 font-bold text-sm shadow-md shadow-orange-500/10 hover:shadow-orange-500/20 transform hover:-translate-y-0.5"
      >
        Sign In
      </Link>
    </nav>
  );
}