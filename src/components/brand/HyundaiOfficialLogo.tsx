interface HyundaiOfficialLogoProps {
  variant?: "blue" | "white";
  className?: string;
}

/**
 * High-DPI vector reproduction of the official Hyundai Motor Company oval emblem
 * and wide geometric HYUNDAI wordmark matching hyundai.com/id/id.
 */
export function HyundaiOfficialLogo({
  variant = "blue",
  className = "h-[24px] w-auto",
}: HyundaiOfficialLogoProps) {
  const fill = variant === "white" ? "#FFFFFF" : "#002C5F";

  return (
    <svg
      viewBox="0 0 264 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="HYUNDAI"
      className={className}
    >
      {/* Official Hyundai Slanted-H Handshake Oval Emblem */}
      <g fill={fill}>
        {/* Outer tapered oval ring */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M34 1.5C15.2 1.5 1.5 8.8 1.5 18C1.5 27.2 15.2 34.5 34 34.5C52.8 34.5 66.5 27.2 66.5 18C66.5 8.8 52.8 1.5 34 1.5ZM34 5.4C18.4 5.4 6.6 11.1 6.6 18C6.6 24.9 18.4 30.6 34 30.6C49.6 30.6 61.4 24.9 61.4 18C61.4 11.1 49.6 5.4 34 5.4Z"
        />
        {/* Sculpted italicized handshake H inside oval */}
        <path d="M23.6 6.2C25.3 5.9 27.4 5.8 29.1 5.9L25.4 16.5C29.8 15.6 36.1 14.3 41.2 12.6L45.1 6.4C46.7 6.8 48.2 7.3 49.5 8.0L41.8 29.7C40.0 30.0 38.0 30.1 36.2 30.0L39.9 19.3C35.2 20.3 29.1 21.7 24.1 23.4L20.1 29.5C18.5 29.1 17.0 28.5 15.7 27.8L23.6 6.2Z" />
      </g>

      {/* Official Wide Geometric HYUNDAI Wordmark */}
      <g fill={fill}>
        {/* H */}
        <path d="M84 7.5H89.5V15.4H102.5V7.5H108V28.5H102.5V20.1H89.5V28.5H84V7.5Z" />
        {/* Y */}
        <path d="M112.5 7.5H118.8L126.1 17.6L133.4 7.5H139.6L128.9 21.6V28.5H123.3V21.6L112.5 7.5Z" />
        {/* U */}
        <path d="M143.5 7.5H149V20.1C149 22.9 150.7 24.1 154.2 24.1H158.3C161.8 24.1 163.5 22.9 163.5 20.1V7.5H169V20.4C169 25.9 165.4 28.7 158.6 28.7H153.9C147.1 28.7 143.5 25.9 143.5 20.4V7.5Z" />
        {/* N */}
        <path d="M174.5 7.5H180.4L194.2 21.8V7.5H199.6V28.5H193.9L179.9 14.0V28.5H174.5V7.5Z" />
        {/* D */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M205.5 7.5H219.2C225.7 7.5 229.5 11.2 229.5 18.0C229.5 24.8 225.7 28.5 219.2 28.5H205.5V7.5ZM211.0 12.1V23.9H218.8C222.3 23.9 224.0 22.0 224.0 18.0C224.0 14.0 222.3 12.1 218.8 12.1H211.0Z"
        />
        {/* A */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M238.4 7.5H244.6L255.2 28.5H249.2L247.1 24.1H235.8L233.7 28.5H227.8L238.4 7.5ZM241.5 13.0L237.8 20.1H245.1L241.5 13.0Z"
        />
        {/* I */}
        <path d="M258.5 7.5H264V28.5H258.5V7.5Z" />
      </g>
    </svg>
  );
}
