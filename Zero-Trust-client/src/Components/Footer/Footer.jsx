import React from "react";
import { FaFacebook, FaGithub, FaLinkedin, FaShieldAlt } from "react-icons/fa";
import { Link } from "react-router";

const quickLinks = [
  { to: "/InputData", label: "Input Survey Data" },
  { to: "/CalculatedData", label: "Calculated Results" },
  { to: "/AboutProject", label: "About the Project" },
];

const socials = [
  { href: "https://www.linkedin.com/in/mohammadjashimuddinrubel/", label: "LinkedIn", Icon: FaLinkedin },
  { href: "https://github.com/MdJashim18", label: "GitHub", Icon: FaGithub },
  { href: "https://www.facebook.com/share/1BEhor8qZ6/", label: "Facebook", Icon: FaFacebook },
];

const Footer = () => {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-gradient-to-b from-white to-slate-50 text-slate-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">

          {/* Brand / project info */}
          <div>
            <Link to="/" className="flex items-center gap-2.5 mb-4 w-fit">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-500 text-white shadow-lg shadow-teal-600/25">
                <FaShieldAlt className="text-lg" />
              </span>
              <span className="flex flex-col leading-none">
                <span className="bg-gradient-to-r from-teal-700 to-emerald-600 bg-clip-text text-lg font-extrabold tracking-tight text-transparent">
                  Zero-Trust
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  Threat Ranking
                </span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-600 max-w-sm">
              Security threat ranking in Zero-Trust cloud-edge environments using a
              Belief Rule Base (BRB) and Evidential Reasoning (ER). It combines expert
              survey beliefs into a transparent risk score for 15 cloud-edge threats.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500 mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2.5">
              {quickLinks.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="group inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-teal-700 transition-colors"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-teal-500/60 group-hover:bg-teal-600 transition-colors" />
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500 mb-4">
              Connect
            </h4>
            <p className="text-sm text-slate-600 mb-4">
              Developed by{" "}
              <span className="font-semibold text-slate-800">Mohammad Jashimuddin Rubel</span>
            </p>
            <div className="flex gap-3">
              {socials.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm hover:border-teal-300 hover:text-teal-700 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>
            &copy; {new Date().getFullYear()} Zero-Trust Cloud-Edge Threat Ranking System. All rights reserved.
          </p>
          <p className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
            BRB · Evidential Reasoning · MCDM
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;