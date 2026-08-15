export const FOOTER_EMAIL = "official.ngcoders@gmail.com";
export const FOOTER_WHATSAPP_URL = "https://wa.me/917993973091";
export const FOOTER_WHATSAPP_LABEL = "WhatsApp · 7993973091";
export const FOOTER_COPY = "© 2026 NextGen Coders · Designed and developed by Team NextGen Coders";

export default function SiteFooter() {
  return <footer className="border-t border-blue-100 bg-[#0d326c] text-white"><div className="container flex flex-col gap-5 py-8 text-sm md:flex-row md:items-center md:justify-between"><div><p className="font-black tracking-[0.18em] text-white">NEXTGEN <span className="text-[#ff9a62]">CODERS</span></p><p className="mt-2 text-blue-100">{FOOTER_COPY}</p></div><div className="flex flex-col gap-2 text-left md:items-end"><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">Need help?</p><a href={`mailto:${FOOTER_EMAIL}`} className="font-semibold text-white underline decoration-[#ff9a62] underline-offset-4 hover:text-[#ff9a62]">{FOOTER_EMAIL}</a><a href={FOOTER_WHATSAPP_URL} target="_blank" rel="noreferrer" className="font-semibold text-white underline decoration-[#ff9a62] underline-offset-4 hover:text-[#ff9a62]">{FOOTER_WHATSAPP_LABEL}</a></div></div></footer>;
}
