import { Mail, Phone, Facebook, Instagram, Twitter, Linkedin } from 'lucide-react';
import type { TeamMember } from '../../types';
import { SectionHeading } from './cards';
import Reveal from './Reveal';

export function TeamCard({ member }: { member: TeamMember }) {
  const socials = [
    { href: member.facebook_url, label: `${member.full_name} on Facebook`, Icon: Facebook },
    { href: member.instagram_url, label: `${member.full_name} on Instagram`, Icon: Instagram },
    { href: member.twitter_url, label: `${member.full_name} on X`, Icon: Twitter },
    { href: member.linkedin_url, label: `${member.full_name} on LinkedIn`, Icon: Linkedin },
  ].filter(s => s.href && s.href !== '#');

  return (
    <article className="card flex h-full flex-col overflow-hidden text-center transition hover:-translate-y-0.5 hover:shadow-lift">
      {member.photo_url ? (
        <img src={member.photo_url} alt={member.full_name} width={800} height={800} decoding="async" loading="lazy" className="h-64 w-full object-cover object-top" />
      ) : (
        <div className="flex h-64 w-full items-center justify-center bg-brand-50" aria-hidden="true">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-500 text-2xl font-extrabold text-white">
            {member.full_name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()}
          </span>
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-[17px] font-bold text-navy">{member.full_name}</h3>
        {member.role && <p className="mt-1 text-sm font-semibold text-accent-600">{member.role}</p>}
        {member.bio && <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-600">{member.bio}</p>}
        {(member.email || member.phone || socials.length > 0) && (
          <div className="mt-4 flex items-center justify-center gap-2 border-t border-slate-100 pt-4">
            {member.email && (
              <a href={`mailto:${member.email}`} aria-label={`Email ${member.full_name}`} className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600 transition hover:bg-brand-500 hover:text-white">
                <Mail className="h-4 w-4" />
              </a>
            )}
            {member.phone && (
              <a href={`tel:${member.phone.replace(/\s/g, '')}`} aria-label={`Call ${member.full_name}`} className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600 transition hover:bg-brand-500 hover:text-white">
                <Phone className="h-4 w-4" />
              </a>
            )}
            {socials.map(({ href, label, Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600 transition hover:bg-brand-500 hover:text-white">
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

export default function TeamSection({ members, heading, description, eyebrow }: {
  members: TeamMember[];
  heading: string;
  description?: string;
  eyebrow?: string;
}) {
  if (!members.length) return null;
  return (
    <div>
      <SectionHeading eyebrow={eyebrow} title={heading} description={description} />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {members.map((m, i) => (
          <Reveal key={m.id} delay={(i % 4) * 70}>
            <TeamCard member={m} />
          </Reveal>
        ))}
      </div>
    </div>
  );
}

export const publishedTeam = (all: TeamMember[]) =>
  [...all].filter(m => m.is_published).sort((a, b) => a.display_order - b.display_order);
