'use client';

export function WelcomeBanner() {
	const now = new Date();
	const hour = now.getHours();
	const greeting =
		hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';

	const dateStr = (() => {
		const s = now.toLocaleDateString('es-PE', {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			year: 'numeric',
		});
		return s.charAt(0).toUpperCase() + s.slice(1);
	})();

	const periodStr = (() => {
		const s = now.toLocaleDateString('es-PE', {
			month: 'long',
			year: 'numeric',
		});
		return s.charAt(0).toUpperCase() + s.slice(1);
	})();

	return (
		<div className="bg-white rounded-lg p-6 shadow-sm">
			<div className="flex items-center justify-between">
				<div>
					<h1
						className="text-2xl font-bold text-text-main mb-1"
						suppressHydrationWarning
					>
						{greeting}
					</h1>
					<p className="text-text-secondary text-sm" suppressHydrationWarning>
						{dateStr}
					</p>
				</div>
				<span
					className="inline-flex items-center px-3 py-1 text-sm font-medium border rounded-full bg-green-50 text-green-700 border-green-200"
					suppressHydrationWarning
				>
					Período: {periodStr}
				</span>
			</div>
		</div>
	);
}
