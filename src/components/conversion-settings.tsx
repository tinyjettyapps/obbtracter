import { ArrowRight } from "lucide-react";
import type { ExtractOptions } from "../lib/api-types";
import { conversionRules } from "../lib/settings";

type Props = {
	options: ExtractOptions;
	onChange: (key: keyof ExtractOptions, on: boolean) => void;
};

export function ConversionSettings({ options, onChange }: Props) {
	return (
		<section className="space-y-3">
			<div>
				<h2 className="text-sm font-medium text-neutral-100">
					Convert on extract
				</h2>
				<p className="mt-0.5 text-xs text-neutral-500">
					Applies to every extract button. Disabled conversions write the
					original bytes. Previews always show the converted form.
				</p>
			</div>
			<ul className="divide-y divide-neutral-800 rounded border border-neutral-800">
				{conversionRules.map((rule) => (
					<li key={rule.key}>
						<label className="flex cursor-pointer items-start gap-3 p-3 hover:bg-neutral-800/40">
							<input
								type="checkbox"
								className="mt-0.5"
								checked={options[rule.key]}
								onChange={(event) => onChange(rule.key, event.target.checked)}
							/>
							<span className="min-w-0 flex-1 space-y-1">
								<span className="flex items-center gap-2 text-xs font-medium text-neutral-200">
									{rule.label}
									<span className="inline-flex items-center gap-1 font-mono text-[11px] font-normal text-neutral-500">
										{rule.from}
										<ArrowRight className="size-3" />
										{rule.to}
									</span>
								</span>
								<span className="block text-xs text-neutral-500">
									{rule.detail}
								</span>
							</span>
						</label>
					</li>
				))}
			</ul>
			<p className="text-xs text-neutral-500">
				Everything else (png, jpeg, json, xml, fonts, atlases, string tables,
				unknown files) is always extracted as-is.
			</p>
		</section>
	);
}
