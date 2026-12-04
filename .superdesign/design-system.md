# Life Studio — design system and redesign contract

## Product
Traditional Chinese, original life-finance strategy sandbox. Desktop first1280x800/1440x900/1920x1080. Preserve single existing financial engine and38 catalog event types; no random decisions or artificial action points. Financial baselines and independent simulations never synchronize implicitly. No account/login belongs in product UI.

## Identity and style
Keep text brand LIFE STUDIO; no selected image logo exists. Font Noto Sans TC, Arial/sans-serif; no serif or decorative fonts. Background#10181D, surface#202D33/compact surface#18242B, text#EDF1EC, muted#AEBCBD, border#3A4B53. Decision gold#DFBC82, income#74D5A6, asset#87B9E8, risk#E98D91, insurance#81C9D1, milestone#B69CDB. Pair semantic color with labels/icons. Original isometric2.5D life scene, readable cards, restrained gold, no neon, gradients or fantasy combat. UI icons simple inline SVG.

## Existing versus redesigned shell
REPRODUCTION must keep existing source layout exactly: many header actions, intro, edit/experience/parallel tabs, HUD, left scroll sidebar, central miniature world, right selected-card detail, bottom hand, fixed playback and below-fold timeline. Screenshot is synthetic test data89years at month0,100000TWD cash,3600debt,96400net worth; reproduce numbers without financial invention.
REDESIGN uses three tasks: 真實資料 / 人生牌桌 / 平行人生. Replace header action wall with project selector, navigation, saved indicator, save and menu. Reuse actual functions; no nonfunctional undo/delete/custom-card/goals buttons. Baseline screen is clean financial form/list, not forced card game. Board is immersive but useful, not SaaS statistic panels.

## Redesign foundations
Spacing4/8/12/16/24/32px; radii8 control/12panel/12card; typography12metadata/14body/16section/24heading/28resource. Native readable forms and visible3px gold focus. Desktop shell56px, concise HUD80px, footer64px, hand176px; remaining space scene and decision area. At1280 left176/right360,1440left200/right400,1920left220/right440; center flex,16px gaps,24px horizontal gutters. Avoid whole-page scroll for main board; panel/form/card strips scroll internally. Tablet/mobile retain access without full mobile redesign.

## Core journey
Welcome -> explicitly verified baseline setup -> create named independent simulation from exact revision -> board select/configure/preview/confirm -> next month -> history fork -> parallel compare -> explicit save. Optional unlinked simulation preserved. No automatic claim example is real; synthetic data labeled demo. First baseline+simulation atomically created only after explicit confirmation (existing Project requires >=1scenario).

## Decision flow
One right decision dock: idle/selected/configuring/preview/confirmed/error. Card select pauses time. Form stays in dock, expandable for complex loan/family fields. Preview shows before/after one-off and continuing effects with full-period detail and first cash gap only when actual data supports it. Confirm adds schedule once; future effects do not happen early. No auto time advance, no auto persistence. Next month primary, autoplay/speed/audio secondary. Cancel keeps work, edited params invalidate preview; stale source/scenario revisions block confirm. Closing or animation cancellation never changes settlement.

## Data safety and future boundaries
Always show baseline identity/revision and simulated versus true. Simulation initial data accessible in simulation settings, not baseline editor. Fork past <=forkMonth and child initial inputs locked. Explicit save includes all scenarios/baselines/histories, import/load replacement warned. Do not invent undo/branch deletion/rename/multiple properties/custom cards/offline serviceworker or personal goals now; these remain future contracts. Parallel comparison aligns elapsed month, displays own ages and source assumptions; existing tree relation can be visualized from parentId without claiming new commands.

## Motion/accessibility
150ms hover/250ms panel/400ms restrained result, respect reduced motion; no financial dependency on animation. Keyboard select/form/preview/confirm/cancel/save; return focus to opener; no hover/drag-only actions; SVG fallback. Full-period table can open a focused accessible detail dialog.
