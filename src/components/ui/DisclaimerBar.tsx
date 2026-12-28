import { Info } from "lucide-react";

interface DisclaimerBarProps {
  title: string;
  body: string;
}

export function DisclaimerBar({ title, body }: DisclaimerBarProps) {
  return (
    <aside
      aria-label={title}
      className="border border-[#D8D8D8] bg-[#F6F3F2] px-5 py-4 text-sm text-[#444444]"
    >
      <div className="flex items-start gap-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#002C5F]" aria-hidden="true" />
        <div>
          <p className="font-semibold text-[#000000]">{title}</p>
          <p className="mt-1 leading-relaxed text-[#595959]">{body}</p>
        </div>
      </div>
    </aside>
  );
}
