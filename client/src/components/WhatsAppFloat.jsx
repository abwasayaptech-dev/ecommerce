import { useCart } from '../context/CartContext';

const formatWhatsAppNumber = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length < 10) return '';
  if (digits.startsWith('03')) {
    return `92${digits.slice(1)}`;
  }
  if (digits.startsWith('0')) {
    return `92${digits.slice(1)}`;
  }
  return digits;
};

export default function WhatsAppFloat() {
  const { settings } = useCart();
  const formattedNumber = formatWhatsAppNumber(settings?.whatsappNumber);
  const message = encodeURIComponent('Hello Barbies! I need help with an order.');

  // Fall back to opening WhatsApp share link if store number has no digits yet
  const href = formattedNumber
    ? `https://wa.me/${formattedNumber}?text=${message}`
    : `https://wa.me/?text=${message}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Hello Barbies on WhatsApp"
      title="Chat on WhatsApp"
      className="hb-whatsapp-float"
    >
      <i className="bi bi-whatsapp" />
    </a>
  );
}
