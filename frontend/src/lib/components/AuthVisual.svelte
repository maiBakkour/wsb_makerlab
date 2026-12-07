<script lang="ts">

	/**
	 * The picture beside (or above) the sign-in and sign-up forms.
	 *
	 * An SWB service robot greeting you at a smart screen whose board carries ONE
	 * blue light trace: it runs across the PCB, leaves the screen and arrives in
	 * the robot's chest as a pulse. Same drawing language as the home and product
	 * art, 2px rounded silver strokes, blue only where something is alive, the
	 * glow in the logo's own `--color-glow`. No key and no padlock: the page is a
	 * welcome, not a vault.
	 *
	 * Purely decorative, so the SVG is `aria-hidden`; the welcome line and the
	 * one-line value statement under it are real text and carry the meaning.
	 * Written with logical properties only, so it mirrors under a forced rtl.
	 *
	 * Phones get the drawing alone, small (the form must stay above the fold,
	 * and it is hidden outright on a very short screen); `md` and up gets the
	 * drawing with its caption in a paper panel.
	 */
	// Copied from frontend_website, with the site's Arabic captions inlined.
	const COPY = {
		signIn: { welcome: 'سعيدون برؤيتك من جديد', value: 'طلباتك وعروض أسعارك وطلبات الخدمة كلها في مكان واحد.' },
		signUp: { welcome: 'أهلاً بك في SWB AI', value: 'حساب مجاني لتطلب القطع واللوحات والمطبوعات وتتابع كل طلب.' }
	};
	let { variant = 'signIn' }: { variant?: 'signIn' | 'signUp' } = $props();
	const copy = $derived(COPY[variant]);

	/**
	 * The blue trace, one continuous path: across the board, out of the screen's
	 * frame, down into the robot's chest panel, ending in a heartbeat. Kept as a
	 * constant because the soft glow underneath draws the very same line.
	 */
	const TRACE =
		'M62 168H128L142 154H186L200 168H296L312 184H330L344 198H374H384L391 186L399 210L406 196H426';
</script>

<div class="visual" data-variant={variant}>
	<svg
		class="art"
		viewBox="0 0 520 316"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
		focusable="false"
	>
		<ellipse cx="260" cy="302" rx="214" ry="8" class="soft" />

		<!-- The smart screen and its stand. -->
		<rect x="40" y="40" width="250" height="170" rx="16" />
		<rect x="54" y="54" width="222" height="142" rx="8" class="face" />
		<path d="M165 210v66" />
		<path d="M120 292h90" />
		<path d="M133 292c0-10 13-16 32-16s32 6 32 16" />

		<!-- The board on the screen: a chip, its traces and their pads. -->
		<g class="board" stroke-width="1.5">
			<rect x="140" y="98" width="50" height="46" rx="6" />
			<path d="M148 98v-8M165 98v-8M182 98v-8M148 144v8M182 144v8" />
			<path d="M140 108H116L104 96H78" />
			<path d="M140 122H88" />
			<path d="M140 134H114L102 146H78" />
			<path d="M190 108H214L226 96H252" />
			<path d="M190 122H256" />
			<path d="M190 134H228L240 146H256" />
			<path d="M165 90V72H120" />
			<path d="M182 90L196 76H236" />
			<circle cx="74" cy="96" r="3.5" />
			<circle cx="84" cy="122" r="3.5" />
			<circle cx="74" cy="146" r="3.5" />
			<circle cx="256" cy="96" r="3.5" />
			<circle cx="260" cy="122" r="3.5" />
			<circle cx="260" cy="146" r="3.5" />
			<circle cx="116" cy="72" r="3.5" />
			<circle cx="240" cy="76" r="3.5" />
			<path d="M156 118h18M156 126h10" />
		</g>

		<!-- The one blue light trace: a soft halo under, the line on top. -->
		<path d={TRACE} class="halo" />
		<path d={TRACE} class="trace" />
		<circle cx="62" cy="168" r="3.5" class="trace-pad" />

		<!-- The robot, waving. -->
		<rect x="352" y="68" width="96" height="66" rx="24" />
		<rect x="364" y="82" width="72" height="34" rx="13" />
		<circle cx="384" cy="99" r="5.5" class="eye" />
		<circle cx="416" cy="99" r="5.5" class="eye" />
		<path d="M400 68V52" />
		<circle cx="400" cy="45" r="6" />
		<path
			d="M362 160h76a14 14 0 0 1 14 14v70a22 22 0 0 1-22 22h-60a22 22 0 0 1-22-22v-70a14 14 0 0 1 14-14Z"
		/>
		<rect x="374" y="176" width="52" height="44" rx="10" />
		<path d="M452 184c24-4 38-22 34-48" />
		<circle cx="485" cy="128" r="8" />
		<path d="M498 112a20 20 0 0 1 8 14" class="ripple" />
		<path d="M506 100a32 32 0 0 1 12 24" class="ripple ripple-2" />
		<circle cx="380" cy="288" r="12" />
		<circle cx="420" cy="288" r="12" />
	</svg>

	<div class="caption">
		<p class="welcome font-display">{copy.welcome}</p>
		<p class="value">{copy.value}</p>
	</div>
</div>

<style>
	.visual {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 1.25rem;
		/* The brand's silver for every line that is not the light. */
		color: var(--color-accent);
		background: var(--color-paper);
		border-radius: 1rem;
		padding: 0.75rem 1rem;
	}

	.art {
		display: block;
		width: 100%;
		height: 100%;
		max-height: 8.5rem;
	}

	/* Phones: drawing only, and not at all on a very short or landscape screen. */
	.caption {
		display: none;
	}
	/* A 360x640 phone still has the whole form above the bottom bar: shrink the
	   drawing first, and drop it altogether once the screen is really short
	   (or on its side). */
	@media (max-height: 700px) {
		.visual {
			padding-block: 0.5rem;
		}
		.art {
			max-height: 4.5rem;
		}
	}
	@media (max-height: 620px) {
		.visual {
			display: none;
		}
	}

	@media (min-width: 48rem) {
		.visual {
			padding: 2rem 1.5rem;
			min-height: 100%;
			gap: 1.75rem;
		}
		.art {
			max-height: none !important;
			height: auto;
			max-width: 30rem;
		}
		.caption {
			display: block;
			text-align: center;
			max-width: 22rem;
		}
		/* Tall enough for the caption again; short laptops keep the drawing only. */
		@media (max-height: 620px) {
			.visual {
				display: flex;
			}
			.caption {
				display: none;
			}
		}
	}

	.welcome {
		font-size: 1.25rem;
		font-weight: 600;
		line-height: 1.3;
		color: var(--color-ink);
	}
	.value {
		margin-block-start: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.55;
		color: var(--color-muted);
	}

	/* Drawing language shared with the home and product art. */
	.soft {
		fill: color-mix(in srgb, var(--color-accent) 12%, transparent);
		stroke: none;
	}
	.face {
		fill: var(--color-surface);
	}
	.board {
		stroke: color-mix(in srgb, var(--color-accent) 70%, transparent);
	}
	.eye {
		fill: var(--color-glow);
		stroke: none;
		filter: drop-shadow(0 0 3px color-mix(in srgb, var(--color-glow) 55%, transparent));
	}
	.trace {
		stroke: var(--color-glow);
		stroke-width: 2.25;
		filter: drop-shadow(0 0 3px color-mix(in srgb, var(--color-glow) 50%, transparent));
	}
	.trace-pad {
		fill: var(--color-surface);
		stroke: var(--color-glow);
		stroke-width: 2;
	}
	.halo {
		stroke: var(--color-glow);
		stroke-width: 7;
		opacity: 0.12;
	}
	.ripple {
		stroke: color-mix(in srgb, var(--color-accent) 55%, transparent);
		stroke-width: 1.75;
	}
	.ripple-2 {
		stroke: color-mix(in srgb, var(--color-accent) 35%, transparent);
	}

	/* A slow breath on the halo only; still for anyone who asked for less motion. */
	@media (prefers-reduced-motion: no-preference) {
		.halo {
			animation: halo-breathe 4.5s ease-in-out infinite;
		}
	}
	@keyframes halo-breathe {
		0%,
		100% {
			opacity: 0.08;
		}
		50% {
			opacity: 0.26;
		}
	}
</style>
