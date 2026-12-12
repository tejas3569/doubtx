import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Globe, MessageSquare, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#000000] text-zinc-400">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo showTagline />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400">
              DoubtX connects curious learners with subject-matter explainers through
              atomic claim-based allocation, structured written &amp; video explanations,
              and transparent Indian Rupee (₹) incentives.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#6D001A] bg-[#6D001A]/25 px-3.5 py-1.5 text-xs text-[#F2B8C6]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#E85D75]" />
              Simulated Payment Mode active until gateway verification is configured
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Platform</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/marketplace" className="transition hover:text-[#F2B8C6]">
                  Question Marketplace
                </Link>
              </li>
              <li>
                <Link to="/upload-doubt" className="transition hover:text-[#F2B8C6]">
                  Ask a Doubt
                </Link>
              </li>
              <li>
                <Link to="/explainer" className="transition hover:text-[#F2B8C6]">
                  Explainer Workspace
                </Link>
              </li>
              <li>
                <Link to="/auth?mode=register" className="transition hover:text-[#F2B8C6]">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Connect</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href="mailto:support@doubtx.in"
                  className="inline-flex items-center gap-2 transition hover:text-[#F2B8C6]"
                >
                  <Mail className="h-4 w-4 text-[#E85D75]" /> support@doubtx.in
                </a>
              </li>
              <li>
                <a
                  href="#faq"
                  className="inline-flex items-center gap-2 transition hover:text-[#F2B8C6]"
                >
                  <MessageSquare className="h-4 w-4 text-[#E85D75]" /> Help &amp; FAQ
                </a>
              </li>
              <li>
                <a
                  href="https://doubtx.example.in"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 transition hover:text-[#F2B8C6]"
                >
                  <Globe className="h-4 w-4 text-[#E85D75]" /> Community Portal
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-zinc-500 sm:flex-row">
          <p>© {new Date().getFullYear()} DoubtX Technologies. Ask. Explain. Earn.</p>
          <div className="flex items-center gap-6">
            <a href="#how-it-works" className="hover:text-white">How It Works</a>
            <a href="#categories" className="hover:text-white">Subjects</a>
            <a href="#faq" className="hover:text-white">FAQ</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
