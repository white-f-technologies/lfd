import { MessageCircle } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { whatsappLink } from '../../lib/utils';

export default function WhatsAppFloat() {
  const { data } = useCms();
  if (!data.settings.whatsapp) return null;
  return (
    <a
      href={whatsappLink(data.settings.whatsapp, `Hello ${data.settings.company_name}, I would like to make an enquiry.`)}
      target="_blank" rel="noopener noreferrer"
      aria-label={`Chat with ${data.settings.company_name} on WhatsApp`}
      className="fixed bottom-5 right-5 z-40 hidden h-14 w-14 items-center justify-center rounded-full bg-[#22c55e] text-white shadow-lift transition hover:scale-105 hover:bg-[#16a34a] lg:flex"
    >
      <MessageCircle className="h-7 w-7" />
    </a>
  );
}
