# Theme

## Compact actual token summary
- Framework: Next.js16 / React19 / TypeScript; native CSS; no Tailwind.
- Font: Noto Sans TC400 locally bundled, Arial/sans-serif fallback.
- Legacy globals: ink #263d33, muted #68796c, paper #f7f6ee, green #355f49, border #dce1d5. Used outside strategyBoard.
- Strategy board overrides: background #10181d, ink #edf1ec, muted #aebcbd, paper #18242b, border #3a4b53, decision #dfbc82, positive #74d5a6, asset #87b9e8, risk #e98d91, protection #81c9d1, milestone #b69cdb.
- Native controls; 9px default radius, focus-visible3px gold. Board max-width1800, padding18px28px. Desktop columns210 / flexible /290; >=1600 columns230 / flexible /320.
- Breakpoints: <=1100 compact two columns, <=700 stacked. Desktop scene height clamp(200px,25vh,300px).
- No formal spacing scale: existing CSS uses varied explicit px. Avoid claiming tokens that do not exist.

## Raw CSS sources
## `src/app/globals.css`

```css
:root{--ink:#263d33;--muted:#68796c;--paper:#f7f6ee;--green:#355f49;--border:#dce1d5}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:"Noto Sans TC",Arial,sans-serif}main{max-width:1480px;margin:auto;padding:30px 42px}button,input,select{font:inherit}button,.fileButton{border:1px solid var(--border);border-radius:9px;background:#fffefa;color:var(--ink);padding:10px 15px;cursor:pointer;display:inline-block}button:hover,.fileButton:hover{background:#e5ebdf}button:disabled{opacity:.45;cursor:not-allowed}button.primary,.selected{background:var(--green)!important;color:white}button:focus-visible,input:focus-visible,select:focus-visible,.fileButton:focus-within{outline:3px solid #bb9860;outline-offset:2px}header{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border);padding-bottom:24px;gap:15px}.brand{font-weight:800;letter-spacing:4px}.brand span{display:block;letter-spacing:2px;font-size:11px;font-weight:400;margin-top:8px}.actions{display:flex;gap:8px;align-items:center}.fileButton{position:relative;overflow:hidden}.fileButton input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}.intro{display:flex;justify-content:space-between;align-items:center;padding:28px 0 20px}.intro small{letter-spacing:3px;font-size:10px;color:var(--muted)}h1{font-size:36px;margin:12px 0}p{line-height:1.7}.intro p{color:var(--muted);margin:0}.age{text-align:right}.age strong{font-size:50px;font-weight:400}.age small{display:block}nav{display:flex;gap:6px;margin-bottom:22px}nav button{min-width:125px}.workspace{display:grid;grid-template-columns:260px minmax(0,1fr);gap:26px}aside{border:1px solid var(--border);background:#f0f1e9;border-radius:16px;padding:20px;height:fit-content}label{display:block;font-size:13px;line-height:1.7;margin:10px 0}input:not([type=checkbox]):not([type=range]):not([type=file]),select{width:100%;border:1px solid #cdd5c8;background:#fffef8;border-radius:7px;padding:9px;color:var(--ink);margin-top:3px}fieldset{border:0;padding:0;margin:0}summary{cursor:pointer;font-weight:600;margin:17px 0}h2{font-size:20px;margin:5px 0 14px}h3{font-size:14px;margin:24px 0 12px}.muted,small{color:var(--muted)}.muted{font-size:12px}.eventCard{display:block;width:100%;text-align:left;padding:17px;margin-bottom:10px;font-weight:600}.eventCard span{display:block;font-size:11px;color:var(--muted);font-weight:400;margin:6px 0 0 21px}.center{min-width:0}.sceneTitle{display:flex;justify-content:space-between;align-items:center}.sceneTitle span{font-size:12px;color:var(--muted)}svg{display:block;width:100%;max-height:390px}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:18px}.metrics>div{background:#fffefa;border:1px solid var(--border);border-radius:12px;padding:18px 12px}.metrics small{font-size:11px}.metrics strong{display:block;font-size:20px;margin-top:10px;font-weight:500;overflow-wrap:anywhere}.negative{color:#a54a36}.ledger{display:flex;gap:20px;flex-wrap:wrap;font-size:11px;color:var(--muted);padding:17px 0}.warning{padding:15px;border:1px solid #cda28d;border-radius:10px;background:#f6e4d7;font-size:13px}.timeline{margin-top:20px;padding:10px 22px 20px;background:#e9ede2;border-radius:14px}.timeline>div:first-child{display:flex;justify-content:space-between;align-items:center}.timeline h3{margin:12px 0}.timeline span{font-size:11px;color:var(--muted)}input[type=range]{width:100%;accent-color:var(--green);margin:15px 0}.transport{display:flex;align-items:center;gap:8px}.transport label{display:flex;align-items:center;gap:8px;margin:0 0 0 auto}.transport select{width:80px;margin:0}.eventList article{display:flex;justify-content:space-between;gap:12px;border-top:1px solid var(--border);padding:15px 0}.eventList strong{display:block;margin-top:6px;font-size:14px}.eventList small{font-size:11px}.eventList button{padding:6px 9px;font-size:12px;margin-left:5px}.editor{position:fixed;inset:0;z-index:5;background:#233a31aa;display:grid;place-items:center;padding:25px;overflow:auto}.editor form{background:var(--paper);padding:28px;border-radius:16px;width:min(440px,100%);max-height:90vh;overflow:auto}.editor .actions{justify-content:flex-end;margin-top:20px}footer{margin-top:30px;padding-top:16px;border-top:1px solid var(--border)}footer p{font-size:13px}footer small{font-size:11px;line-height:1.8}.compareSelect{display:flex;flex-wrap:wrap;gap:20px}.compareSelect label{display:flex;gap:7px;align-items:center}.comparisons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}.comparisons article{border:1px solid var(--border);padding:15px;border-radius:14px}.comparisons p{font-size:12px}.comparisons .metrics{grid-template-columns:1fr 1fr}.comparisons .metrics strong{font-size:16px}@media(max-width:900px){main{padding:20px}.workspace{grid-template-columns:210px minmax(0,1fr);gap:15px}.metrics{grid-template-columns:1fr 1fr}.comparisons{grid-template-columns:1fr}.transport{flex-wrap:wrap}}@media(max-width:650px){header{align-items:flex-start;flex-direction:column}.intro{padding-top:20px}h1{font-size:28px}.age strong{font-size:38px}.workspace{grid-template-columns:1fr}aside{order:2}.metrics strong{font-size:18px}nav button{min-width:0;flex:1}.transport label{margin-left:0}.eventList article{flex-wrap:wrap}}
.engineVersion{font-size:12px;color:var(--muted);line-height:1.7}.debtSchedule{padding:12px;margin:12px 0;border:1px solid var(--border);border-radius:10px;background:var(--paper)}.debtSchedule h4{margin:0;font-size:13px}fieldset>button{margin-top:12px;margin-right:6px}.checkboxLabel{display:flex;align-items:flex-start;gap:8px}.migrationPreview{background:var(--paper);padding:28px;border-radius:16px;width:min(600px,100%);max-height:90vh;overflow:auto}.migrationPreview p{font-size:13px;overflow-wrap:anywhere}.migrationPreview .actions{flex-wrap:wrap}.previewRows{margin:20px 0;border-top:1px solid var(--border);border-bottom:1px solid var(--border)}header .actions{flex-wrap:wrap}footer p{overflow-wrap:anywhere;white-space:pre-wrap}
.sceneTitle{gap:12px}.sceneTitle h2{min-width:0;overflow-wrap:anywhere}.sceneTitle span{flex-shrink:0}.comparisons h2,.compareSelect label{min-width:0;max-width:100%;overflow-wrap:anywhere}.compareSelect input{flex-shrink:0}

.eventTimeline{min-width:0;margin:24px 0}.trackHeading{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.trackHeading h3{overflow-wrap:anywhere;min-width:0}.eventTimeline p{font-size:12px;line-height:1.8}.trackScroll{overflow-x:auto;max-width:100%;border:1px solid var(--border);border-radius:12px;background:var(--paper)}.trackCanvas{position:relative}.trackRuler{height:30px;position:relative;border-bottom:1px solid var(--border)}.trackRuler span{position:absolute;font-size:10px;white-space:nowrap;top:8px}.trackLane{position:relative;border-bottom:1px solid var(--border);background:repeating-linear-gradient(90deg,transparent 0,transparent 191px,#dfe5da 191px,#dfe5da 192px);background-position:104px 0}.trackLabel{position:sticky;left:0;display:flex;align-items:center;width:104px;height:100%;background:#f4f5ed;border-right:1px solid var(--border);padding:12px;z-index:3;font-size:13px}.trackCard{position:absolute;min-height:60px;text-align:left;padding:8px 12px;background:#e7efe2;border-color:#a3b69c;z-index:2;touch-action:pan-y;user-select:none}.trackCard strong,.trackCard span{display:block;font-size:12px;white-space:nowrap}.trackCard span{font-size:10px;margin-top:4px}.trackCard.locked{background:#eeeae0;color:#716c63;cursor:pointer}.trackCard.moving{box-shadow:0 4px 12px #233a3144;z-index:4;cursor:grabbing}.trackLocked{position:absolute;top:0;bottom:0;background:#b2aaa522;pointer-events:none}.trackPlayhead{position:absolute;top:0;bottom:0;border-left:2px solid #a65342;pointer-events:none;z-index:4}.trackEmpty{position:absolute;top:30px;font-size:12px;color:var(--muted)}

.libraryTrigger{width:100%;margin-bottom:12px;text-align:left;border-color:var(--green);background:#e5eddf}.libraryTrigger span{display:block;font-size:11px;margin-top:5px;color:var(--muted)}.libraryPanel{position:relative;width:min(980px,100%);max-height:90vh;overflow:auto;padding:28px;background:var(--paper);border-radius:16px}.libraryHeading{padding-right:140px}.libraryHeading small{letter-spacing:2px;color:var(--muted);font-size:10px}.libraryHeading h2{margin:8px 0}.libraryHeading p{font-size:13px;line-height:1.8}.libraryClose{position:absolute;top:28px;right:28px}.libraryFilters{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0}.libraryFilters button[aria-pressed=true]{background:var(--green);color:white}.libraryGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.libraryGrid article{border:1px solid var(--border);border-radius:12px;padding:22px;background:#fffdf7}.libraryGrid h3{margin:8px 0}.libraryGrid small{font-size:11px;color:var(--muted)}.libraryGrid p,.libraryGrid dl{font-size:12px;line-height:1.8}.libraryGrid dt{font-weight:600;margin-top:12px}.libraryGrid dd{margin:3px 0 16px;color:var(--muted)}.libraryEmpty{padding:36px;text-align:center}.eventWorkspace{display:flex;flex-wrap:wrap;gap:0;width:min(1120px,100%);max-height:90vh;overflow:auto;background:var(--paper);border-radius:16px}.editor .eventWorkspace form{flex:1 1 320px;min-width:0;width:auto;max-height:none;border-radius:0;padding:24px}.impactPreview{flex:1.5 1 420px;min-width:0;padding:24px;background:#eef2e8;overflow-x:auto}.impactPreview h3{margin-top:0}.impactPreview p{font-size:12px;line-height:1.8}.impactPreview table{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}.impactPreview caption{text-align:left;color:var(--muted);padding:8px 0;font-size:11px}.impactPreview th,.impactPreview td{padding:12px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid var(--border)}.impactPreview th:first-child{text-align:left}.impactPreview thead th{font-weight:500;color:var(--muted)}.impactMonth th{padding-top:20px;color:var(--green)}
/* PC journey and studio hierarchy */
.eyebrow{font-size:10px;letter-spacing:3px;color:#7b8d75;font-weight:600}.welcomePage,.setupPage{max-width:1600px;padding:32px 56px}.welcomeEdition{font-size:10px;letter-spacing:3px;color:var(--muted)}.welcomeHero{display:grid;grid-template-columns:minmax(300px,.8fr) minmax(0,1.2fr);gap:50px;align-items:center;min-height:580px}.welcomeCopy h1{font-size:clamp(40px,4.5vw,72px);font-weight:500;line-height:1.25;letter-spacing:-2px;margin:22px 0}.welcomeCopy>p:not(.eyebrow){line-height:2;font-size:17px;color:var(--muted)}.welcomeCopy p[role=status]{font-size:12px;max-width:430px}.welcomeActions{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}.welcomeActions button{padding:16px 22px}.welcomeActions button.primary span{margin-left:22px}.welcomeSecondary{display:flex;gap:14px;margin-top:16px;flex-wrap:wrap}.welcomeSecondary button,.welcomeSecondary .fileButton{background:transparent;font-size:12px;border-color:transparent;padding-left:0}.welcomeWorld{position:relative;border-radius:40px;background:radial-gradient(ellipse at center,#e2e9d6 0,#f4f4eb 67%);min-width:0}.welcomeWorld>svg{display:block;width:100%;min-height:350px}.worldCaption{display:flex;gap:16px;align-items:center;margin:12px 30px 30px}.worldCaption>span{width:40px;height:40px;display:grid;place-items:center;border:1px solid #bac7ad;border-radius:50%;font-size:12px}.worldCaption strong{font-size:13px;font-weight:500}.worldCaption p{font-size:10px;color:var(--muted);letter-spacing:1px}.journeyPrinciples{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:40px;border-top:1px solid var(--border);padding-top:30px}.journeyPrinciples small{font-size:10px;letter-spacing:2px;color:var(--muted)}.journeyPrinciples h2{font-size:19px;font-weight:500}.journeyPrinciples p{font-size:12px;line-height:1.9;color:var(--muted)}.setupLayout{display:grid;grid-template-columns:minmax(300px,1fr) minmax(0,1fr);gap:64px;padding-top:40px}.setupQuestions h1{font-weight:500;font-size:36px}.setupQuestions form{max-width:530px}.setupQuestions label{margin-top:20px;font-size:13px}.setupQuestions input{padding:14px}.setupQuestions .muted{font-size:12px;line-height:1.9}.setupSteps{padding:0;list-style:none;display:flex;gap:12px;margin:24px 0 38px;flex-wrap:wrap}.setupSteps li{font-size:10px;color:var(--muted);display:flex;align-items:center;gap:5px}.setupSteps li span{border:1px solid var(--border);display:grid;place-items:center;width:23px;height:23px;border-radius:50%}.setupSteps li[aria-current=step]{color:var(--green);font-weight:700}.setupSteps li[aria-current=step] span{background:var(--green);color:white}.setupNavigation{display:flex;justify-content:space-between;margin-top:28px}.setupPreview{border:0;background:linear-gradient(150deg,#e5ecdc,#f1efe3);padding:30px;border-radius:28px;min-width:0}.setupPreview>svg{width:100%;display:block}.setupPreview>h2{font-weight:500;margin-bottom:8px;overflow-wrap:anywhere}.setupPreview>p{font-size:12px;color:var(--muted)}.setupNumbers{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:28px}.setupNumbers div{border-top:1px solid #c7d2bc;padding-top:20px}.setupNumbers small{font-size:11px;color:var(--muted)}.setupNumbers strong{display:block;font-size:25px;font-weight:500;margin-top:8px;overflow-wrap:anywhere}.setupReview{margin:24px 0;padding:16px;background:#eaf0e2;border-radius:12px}.setupReview h2{font-size:16px}.setupReview p{font-size:12px;line-height:1.8}.setupPlaceholder{min-height:250px;display:grid;place-items:center}.workspaceState{font-size:11px;border:1px solid var(--border);border-radius:30px;padding:8px 12px;color:var(--muted);margin-left:auto;margin-right:14px}.studio header .actions{gap:6px}.studio header button,.studio header .fileButton{font-size:12px;padding:8px 12px}.studio .intro{padding:18px 0 10px}.studio .intro h1{font-size:25px;margin:10px 0}.studio .intro p{font-size:12px}.studio .intro .age strong{font-size:40px}.studio .engineVersion{font-size:10px}.worldStage{background:linear-gradient(135deg,#e9eedf,#f7f4e8);border:1px solid #e1e5d8;border-radius:24px;margin-top:16px;overflow:hidden}.worldStage>svg{width:100%;display:block}.studio .sceneTitle h2{font-size:20px;font-weight:500}.studio footer p[role=status]{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);background:#fffef8ed;box-shadow:0 6px 28px #344e3b22;border:1px solid var(--border);border-radius:12px;padding:10px 18px;z-index:4;max-width:calc(100vw - 40px);font-size:12px}.studio footer{padding-bottom:50px}
@media(min-width:1000px){.studio{max-width:1600px;padding:22px 32px}.studio .workspace{grid-template-columns:250px minmax(0,1fr);gap:24px}.studio .workspace>aside{position:sticky;top:18px;max-height:calc(100vh - 36px);overflow-y:auto;padding:18px}.studio .center>.metrics{grid-template-columns:repeat(5,minmax(0,1fr));margin-top:6px}.studio .center>.metrics strong{font-size:clamp(14px,1.4vw,21px);font-variant-numeric:tabular-nums}.studio .center>.metrics>div{padding:14px 12px}.studio .center>.metrics small{font-size:10px}.studio .ledger{padding:12px 0}.studio .timeline{margin-top:14px;padding:16px}.studio .eventTimeline{margin-top:16px}}
@media(min-width:1000px){.studio{position:relative}.studio header{padding-bottom:16px}.studio .intro{position:absolute;right:32px;top:100px;padding:0}.studio .intro>div:first-child{display:none}.studio .intro .age strong{font-size:29px}.studio .intro .age{font-size:12px}.studio .intro .age small{font-size:10px}.studio nav{padding-right:180px;margin-bottom:16px}.studio .engineVersion{margin:10px 0}.studio .worldStage{height:clamp(240px,38vh,400px)}.studio .worldStage>svg{height:100%;width:100%}}
.lifeWorld{position:relative;width:100%;min-width:0}.lifeWorld>svg{display:block;width:100%;height:100%}.worldStage>.lifeWorld{height:100%}.welcomeWorld>.lifeWorld{min-height:350px;display:grid;align-content:center}.worldHotspot{position:absolute;transform:translate(-50%,-50%);border:1px solid #d7dfc9;background:#fffef4e8;border-radius:24px;box-shadow:0 5px 14px #3e5b4120;padding:7px 12px;display:flex;align-items:center;gap:6px;font-size:10px;white-space:nowrap;backdrop-filter:blur(8px)}.worldHotspot span{font-size:13px;color:#6a8468}.worldHotspot:hover{background:#fffdf5;box-shadow:0 7px 16px #3e5b4135}.worldHotspot.attention{border-color:#d9b76d;background:#f7ebc8}.worldHotspot:focus-visible{outline:3px solid #ba9554;outline-offset:3px}.worldInspector{background:var(--paper);width:min(460px,100%);max-height:90vh;overflow:auto;padding:28px;border-radius:20px;box-shadow:0 20px 80px #263d3320}.worldInspector h2{font-size:26px;font-weight:500}.worldInspector p{font-size:13px;line-height:1.9}.worldInspector dl{margin:24px 0}.worldInspector dl>div{display:flex;justify-content:space-between;gap:20px;padding:13px 0;border-bottom:1px solid var(--border);font-size:13px}.worldInspector dd{margin:0;font-variant-numeric:tabular-nums}.worldInspector dt{color:var(--muted)}.worldInspector .actions{display:flex;flex-wrap:wrap;gap:10px}.modelGallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}.modelGallery article{background:#e9eedf;border:1px solid var(--border);border-radius:20px;padding:24px;min-width:0}.modelGallery svg{width:100%;height:260px}.modelGallery h2{font-size:16px}.modelGallery p{font-size:12px;color:var(--muted)}
.lifeWorld{aspect-ratio:2/1}.worldStaticLabels{font-size:13px;letter-spacing:.5px}.setupPreview>.lifeWorld{margin-top:18px}@media(min-width:1000px){.worldStage>.lifeWorld{width:min(100%,clamp(480px,76vh,800px));height:100%;margin:auto}}

.worldHotspot{font-size:12px}
.worldCanvas{position:absolute;inset:0;pointer-events:none}.worldCanvas canvas{display:block;width:100%;height:100%}.lifeWorld[data-renderer=pixi]>svg{opacity:0;pointer-events:none}.worldLegend{position:absolute;bottom:3px;left:0;right:0;text-align:center;color:#526f59;font-size:11px;pointer-events:none}.lifeWorld:not([data-renderer=pixi]) .worldLegend{display:none}

.worldLoading{position:absolute;top:6px;left:10px;z-index:1;font-size:11px;color:var(--muted);background:var(--paper);border-radius:12px;padding:5px 10px;pointer-events:none}

.presentationSettings{border:1px solid var(--border);border-radius:14px;padding:12px 16px;margin-top:16px;font-size:12px}.presentationSettings>div{display:flex;align-items:center;flex-wrap:wrap;gap:16px;padding-top:12px}.presentationSettings label{display:flex;align-items:center;gap:6px;white-space:nowrap;margin:0}.presentationSettings select{width:auto;min-width:80px}.presentationSettings small{color:var(--muted)}

.trackTools{display:flex;align-items:end;flex-wrap:wrap;gap:14px;margin:12px 0}.trackTools label{font-size:12px;margin:0;min-width:0}.trackTools select{width:auto;max-width:280px}.trackTools form{display:flex;align-items:end;gap:8px}.trackTools input{max-width:112px}.trackTools button{font-size:12px}.trackScroll{max-height:520px;overflow:auto;scrollbar-gutter:stable;scroll-padding:38px 8px 8px 112px}.trackRuler{position:sticky;top:0;z-index:6;background:var(--paper)}.trackLabel{top:30px;height:64px}.trackDuration{position:absolute;bottom:0;left:0;height:3px;background:#77966b;border-radius:0 0 6px 6px;pointer-events:none}

.gapChoices{background:var(--paper);padding:28px;border-radius:20px;width:min(780px,100%);max-height:90vh;overflow:auto}.gapChoices h2{font-size:25px;font-weight:500}.gapChoices p{font-size:13px;line-height:1.8}.gapChoices .actions{flex-wrap:wrap}.gapChoices fieldset{border:0;padding:0;margin:0}.gapLedger{display:grid;grid-template-columns:1fr 1fr;gap:0 24px;font-size:13px}.gapLedger>div{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--border)}.gapLedger dd{margin:0;font-variant-numeric:tabular-nums}.gapPreview{margin-top:20px;padding:18px;background:#e9eee1;border-radius:14px}.gapPreviewScroll{max-width:100%;overflow:auto}.gapPreview table{width:100%;border-collapse:collapse;font-size:12px;white-space:nowrap;margin-bottom:18px}.gapPreview th,.gapPreview td{text-align:left;padding:9px;border-bottom:1px solid #d1dac8}.gapFollowUp{border:1px solid var(--border);border-radius:14px;padding:12px 16px;margin:16px 0;background:#eaf0e3;font-size:12px}.gapFollowUp p{margin-top:0}.gapFollowUp button{font-size:12px;margin-right:8px}.warning>button{margin-left:12px;font-size:12px}

.gapChoices form{width:100%;padding:0;max-height:none;overflow:visible;background:transparent}

.trackScroll{isolation:isolate}

.memoirPanel{background:var(--paper);padding:28px;border-radius:20px;width:min(980px,100%);max-height:90vh;overflow:auto}.memoirPanel h2{font-size:26px;font-weight:500}.memoirPanel p{font-size:13px;line-height:1.8}.memoirTools{display:flex;gap:16px;flex-wrap:wrap}.memoirTools label{font-size:12px;min-width:0}.memoirTools select{max-width:100%;width:auto}.memoirContext{padding:12px 0;border-bottom:1px solid var(--border)}.memoirEntries{list-style:none;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:16px}.memoirEntries>li{border:1px solid var(--border);border-radius:15px;padding:20px;background:#eef2e7;min-width:0;overflow-wrap:anywhere}.memoirEntries h3{font-size:17px}.memoirStamp{font-size:12px;color:#42644d}.memoirStamp span{display:block;color:var(--muted);font-size:11px;margin-top:5px}.memoirEntries dl{font-size:12px}.memoirEntries dl>div{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #dbe2d2}.memoirEntries dd{margin:0;font-variant-numeric:tabular-nums}.memoirEntries details{font-size:11px;margin:12px 0}.memoirEntries button{font-size:12px}.memoirPages{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12px}.memoirPages button{font-size:12px}.memoirEmpty{padding:18px;border:1px dashed #c7d3bd;border-radius:12px}

.initialDetails{margin:16px 0;padding:14px;background:#f4f5ed;border:1px solid #d9dfcd;border-radius:12px}.initialDetails details{padding:10px 0}.initialDetails summary{cursor:pointer;font-weight:600}.detailRow{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 0;border-bottom:1px solid #d9dfcd}.detailRow button{grid-column:1/-1;justify-self:start}.initialDetails input{min-width:0;width:100%}.setupQuestions .initialDetails{max-width:100%}
.workspace aside .detailRow{grid-template-columns:1fr}.workspace aside .initialDetails{padding:10px}.workspace aside .initialDetails summary{line-height:1.6}

.avatarSettings{margin:16px 0;padding:14px;border:1px solid #d9dfcd;border-radius:12px;background:#f4f5ed}.avatarSettingsPreview{display:flex;align-items:center;gap:10px}.avatarSettingsPreview svg{width:90px;flex-shrink:0}.avatarSettingsPreview p{font-size:12px}.avatarSettings label{display:block}.avatarSettings select{width:100%;margin:6px 0 12px}.workspace aside .avatarSettingsPreview{display:block}.workspace aside .avatarSettingsPreview svg{display:block;margin:auto}.worldAvatarLabel{position:absolute;top:10px;right:14px;font-size:11px;color:#42604e;background:#fafaf1e8;border-radius:20px;padding:6px 10px;pointer-events:none}
.setupQuestions .avatarSettings{display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;padding:12px;margin:12px 0}.setupQuestions .avatarSettings>h3,.setupQuestions .avatarSettingsPreview{grid-column:1/-1}.setupQuestions .avatarSettings h3{margin:0}.setupQuestions .avatarSettingsPreview svg{width:70px;height:80px}.setupQuestions .avatarSettings p{margin:4px 0}.setupQuestions .avatarSettings select{margin:4px 0 0}

.itemizedStudio:focus{outline:none}.itemizedControls{display:grid;grid-template-columns:minmax(180px,260px) 1fr;gap:18px;align-items:center;border:1px solid var(--border);border-radius:14px;padding:18px;margin:18px 0}.itemizedControls>label{margin:0}.itemizedControls .timelineControls{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.itemizedControls .timelineControls label{flex:1;min-width:180px;margin:0}.itemizedControls fieldset{grid-column:1/-1;border:0;display:flex;gap:16px;flex-wrap:wrap;padding:0}.itemizedControls fieldset label{display:flex;align-items:center;gap:6px;font-size:13px}.itemizedControls input[type=checkbox]{width:auto}.itemizedGroups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin:24px 0}.itemizedGroups section{min-width:0;background:#fffdf7;border:1px solid var(--border);border-radius:14px;padding:20px;max-height:420px;overflow:auto}.itemizedGroups h2{font-size:18px;margin-top:0}.itemizedStudio table{border-collapse:collapse;width:100%;font-size:13px;font-variant-numeric:tabular-nums}.itemizedStudio th,.itemizedStudio td{padding:12px 8px;border-bottom:1px solid var(--border);text-align:right}.itemizedStudio th:first-child,.itemizedStudio td:first-child{text-align:left;overflow-wrap:anywhere}.itemizedStudio thead th{font-size:11px;color:var(--muted);font-weight:500}.itemizedBody>section{margin:24px 0}.itemizedStudio section[aria-label="平行人生比較"] article{padding:20px;margin:20px 0;background:#fffdf7;border:1px solid var(--border);border-radius:14px}.itemizedStudio details{padding:16px;background:#eef2e8;border-radius:12px}.itemizedStudio footer{margin:24px 0;color:var(--muted)}

.itemizedStudio .metrics{grid-template-columns:repeat(5,minmax(0,1fr))}.itemizedStudio .metrics strong{font-size:clamp(16px,1.35vw,22px)}

.itemizedFork{display:flex;align-items:end;gap:12px;flex-wrap:wrap;padding:16px 0;border-bottom:1px solid var(--border)}.itemizedFork label{width:240px;margin:0}.itemizedFork p{flex-basis:100%;font-size:12px;margin:0}

.itemizedMigration label { display: block; margin: .75rem 0; }
.itemizedMigration select, .itemizedMigration input:not([type=checkbox]) { max-width: 100%; margin: .25rem 0; }
.itemizedMigration table { width: 100%; border-collapse: collapse; }
.itemizedMigration th, .itemizedMigration td { padding: .4rem; text-align: left; overflow-wrap: anywhere; border-bottom: 1px solid var(--border, #d4c9bb); }
.migrationMonthTable { max-height: 24rem; overflow: auto; margin: 1rem 0; }

.itemizedEventCards { display: flex; flex-wrap: wrap; gap: .5rem; }
.itemizedEventCards p { flex-basis: 100%; font-size: 13px; }
.itemizedBody section[aria-label="人生事件"] li { padding: .8rem 0; border-bottom: 1px solid var(--border); }
.itemizedBody section[aria-label="人生事件"] .actions { margin-top: .6rem; flex-wrap: wrap; }
.itemizedEventEditor label { margin: .75rem 0; }
.itemizedEventEditor table { width: 100%; border-collapse: collapse; font-size: 13px; }
.itemizedEventEditor th, .itemizedEventEditor td { padding: .4rem; text-align: left; overflow-wrap: anywhere; border-bottom: 1px solid var(--border); }
/* One shared desktop workspace: world, tools and financial state. */
.studioGrid{display:grid;grid-template-columns:210px minmax(0,1fr) 285px;gap:18px;align-items:start;margin-top:20px}
.studioSidebar,.studioWorld,.studioFinances{min-width:0}.studioSidebar{background:#ffffff95;border:1px solid #dce4d5;border-radius:18px;padding:14px;max-height:650px;overflow:auto}.studioSidebar h2{font-size:18px}.eventShortcuts{display:grid;gap:5px;margin:10px 0}.studioSidebar button{max-width:100%}.studioSidebar .itemizedFork{display:block;padding:0;border:0}.studioWorld .worldStage{min-height:260px}.studioFinances{background:#ffffff95;border-radius:18px;padding:14px;overflow:auto;max-height:650px}.studioFinances .metrics{grid-template-columns:1fr 1fr;gap:8px}.studioFinances .metrics>div{padding:9px}.studioFinances .metrics strong{font-size:18px}.studioFinances .ledger{display:flex;flex-direction:column;gap:6px}.studioFinances details{margin-top:15px;overflow:auto}.studioFinances th,.studioFinances td{font-size:12px;padding:5px}.playbackBar{display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:16px 0}.playbackBar label{margin:0}.playbackBar input[type=range]{min-width:190px}.unifiedStudio .comparisons{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.unifiedStudio .comparisons article{min-width:0;padding:10px}.unifiedStudio .comparisons .metrics{grid-template-columns:1fr 1fr}.unifiedStudio .comparisons .metrics strong{font-size:16px}.unifiedStudio .comparisons .ledger{display:flex;flex-direction:column}.unifiedStudio .lifeWorld{min-width:0}
@media(max-width:1100px){.studioGrid{grid-template-columns:190px minmax(0,1fr)}.studioFinances{grid-column:1/-1;max-height:none}.studioFinances .metrics{grid-template-columns:repeat(5,minmax(0,1fr))}}
@media(max-width:700px){.studioGrid{grid-template-columns:minmax(0,1fr)}.studioSidebar,.studioFinances{max-height:none}.studioFinances .metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.unifiedStudio .comparisons{grid-template-columns:1fr}.playbackBar{gap:8px}.studioGrid table{max-width:100%}}

.studioSidebar input,.studioSidebar select{width:100%;min-width:0;max-width:100%}.studioSidebar form{min-width:0}.studioSidebar fieldset{min-width:0}

.familyPanel{width:min(1050px,96vw);max-height:90vh;overflow:auto;background:var(--paper);padding:28px;border-radius:20px;box-shadow:0 20px 80px #263d3320;min-width:0}.familyPanel fieldset{min-width:0;margin:14px 0;border:1px solid var(--border);border-radius:12px;padding:14px}.familyPanel label{display:flex;flex-direction:column;gap:6px;margin:10px 0}.familyPanel input,.familyPanel select{min-width:0;max-width:100%}.familyOverview{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}.familyOverview li{border:1px solid var(--border);border-radius:14px;padding:14px;overflow-wrap:anywhere}.familyCompare{display:grid;grid-template-columns:1fr 1fr;gap:16px}.familyCompare>section{min-width:0;background:#fffefa;border:1px solid var(--border);border-radius:12px;padding:14px}.familyTableScroll{overflow:auto;max-height:320px;margin:14px 0}.familyTableScroll table{width:100%;border-collapse:collapse}.familyTableScroll th,.familyTableScroll td{padding:8px;text-align:left;border-bottom:1px solid var(--border);font-variant-numeric:tabular-nums}.familyPanel .actions{flex-wrap:wrap}.familyStateList{padding-left:20px;overflow-wrap:anywhere}.familyImpact{border-top:1px solid var(--border);margin-top:20px;padding-top:12px}.familyPanel small{color:var(--muted)}
@media(max-width:700px){.familyPanel{padding:18px}.familyCompare{grid-template-columns:1fr}.familyOverview{grid-template-columns:1fr}}

.familyWorldLayer{position:absolute;inset:0;pointer-events:none}.familyWorldLayer svg{width:100%;height:100%}

.educationWorldLayer{position:absolute;inset:0;pointer-events:none}.educationWorldLayer svg{width:100%;height:100%}

.planScheduleCard{overflow:hidden;background:#edf2e8}.planScheduleCard.cancelled{background:#eeeae0}.planScheduleCard strong,.planScheduleCard span{overflow:hidden;text-overflow:ellipsis}.planScheduleLane .trackLabel{overflow-wrap:anywhere;overflow:hidden;max-height:100%}

.planScheduleCard .planCancelledNote{color:#755a38;font-weight:600}

.garageWorldLayer{position:absolute;inset:0;pointer-events:none}.garageWorldLayer svg{width:100%;height:100%}

.familyOverview li{min-width:0;overflow-wrap:anywhere}.familyPanel select{min-width:0;max-width:100%}

.careerChoice{display:flex!important;align-items:center;gap:.6rem}.careerChoice input[type=checkbox]{width:auto;min-width:auto;flex:0 0 auto}

.medicalWorldLayer{position:absolute;inset:0;pointer-events:none}.medicalWorldLayer svg{width:100%;height:100%}

.investmentWorldLayer{position:absolute;inset:0;pointer-events:none}.investmentWorldLayer svg{width:100%;height:100%}

.monthInput{min-width:0;margin:12px 0}.monthInput .monthAgeOutput{display:block;font-size:13px;color:var(--muted);margin:4px 0}.monthInput small{display:block;margin-top:6px}.ageInputs{display:flex;flex-wrap:wrap;gap:12px}.ageInputs label{flex:1;min-width:120px}.monthInput details{margin:8px 0}.monthInput summary,.setupGroup summary{cursor:pointer;padding:8px 0}.setupGroup{border-top:1px solid var(--border);margin:16px 0;padding-top:12px}.setupGroup h2{font-size:18px}.setupGroup ul{font-size:13px;padding-left:20px}.setupPreview .familyTableScroll{max-height:240px}.setupQuestions h1:focus{outline:2px solid var(--accent);outline-offset:4px}.trackTools .monthInput{flex:1;max-width:360px}.setupQuestions .familyTableScroll{max-height:260px}.setupGroup input,.setupGroup select{max-width:100%}

.arrivalPanel{background:var(--paper);border-radius:20px;box-shadow:0 20px 80px #263d3320;width:min(900px,100%);max-height:88vh;overflow:auto;padding:24px;overflow-wrap:anywhere}.arrivalParameters{margin:12px 0}.arrivalParameters>div{display:grid;grid-template-columns:minmax(100px,1fr) minmax(0,3fr);gap:12px;padding:6px;border-bottom:1px solid var(--border)}.arrivalParameters dd{margin:0;min-width:0}.arrivalParameters ol{padding-left:20px}.arrivalPanel button{margin:6px}.arrivalPanel table{width:100%}.arrivalPanel td{overflow-wrap:anywhere}.arrivalPanel .lifeWorld{max-height:300px}

.arrivalPanel table{border-collapse:collapse;font-size:13px}.arrivalPanel th,.arrivalPanel td{text-align:left;padding:10px;border-bottom:1px solid var(--border)}.arrivalPanel td:last-child{white-space:nowrap;font-variant-numeric:tabular-nums}.arrivalPanel h2:focus{outline:2px solid #bb9860;outline-offset:4px}
.arrivalPanel .tableScroll{max-width:100%;overflow:auto}
.eventSceneWorld{position:relative}.eventSceneWorld .lifeWorld{max-height:none}.eventAreaOverlay{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}.eventAreaOverlay text{font-size:22px;font-weight:700;fill:var(--green);paint-order:stroke;stroke:var(--paper);stroke-width:7px;stroke-linejoin:round}.eventAreaRing{fill:#edc56e26;stroke:#a97a29;stroke-width:4;animation:eventAreaArrive .8s ease-out 1}.eventMoneyPath{width:100%;max-height:120px;color:var(--green)}.eventMoneyPath rect{fill:#e5ebdf;stroke:var(--border)}.eventMoneyPath text{fill:var(--ink);font-size:18px}.moneyTravel{fill:none;stroke:currentColor;stroke-width:4;stroke-dasharray:10 8;animation:moneyTravel .9s linear 1}.sceneCaption{font-weight:600}@keyframes moneyTravel{from{stroke-dashoffset:72}to{stroke-dashoffset:0}}@keyframes eventAreaArrive{from{opacity:.2;stroke-width:12}to{opacity:1;stroke-width:4}}.eventScene.reduced .moneyTravel,.eventScene.reduced .eventAreaRing{animation:none}@media(prefers-reduced-motion:reduce){.eventScene .moneyTravel,.eventScene .eventAreaRing{animation:none}}
.newCardPalette{margin:12px 0;padding:12px;border:1px solid var(--border);border-radius:12px;background:#f0f1e9}.newCardOptions{display:flex;flex-wrap:wrap;gap:8px;max-height:180px;overflow:auto;padding:6px}.newCardOptions button{font-size:12px;cursor:grab}.newCardOptions button[aria-pressed=true]{outline:2px solid var(--green)}.newCardPalette form{max-width:420px}.newCardPalette p{font-size:13px}
.newCardPalette section{display:grid;grid-template-columns:minmax(0,1fr) minmax(240px,360px);gap:12px}.newCardPalette section>p,.newCardPalette section>label{grid-column:1/-1}.newCardOptions{align-self:start}.newCardPalette form{margin:0}.newCardPalette section>label{margin:0}@media(max-width:700px){.newCardPalette section{grid-template-columns:minmax(0,1fr)}}

/* Read-only original/effective schedules and bounded occurrence markers. */
.scheduleOriginal{position:absolute;top:55px;height:12px;background:#d9ddd5;border:1px dashed #899487;pointer-events:none;overflow:hidden}.scheduleOriginal>i{display:block;height:100%;background:#62846a}.scheduleSummary{position:absolute;top:8px;max-width:min(560px,60vw);font-size:11px;white-space:normal;text-align:left;z-index:1}.cycleMarker{position:absolute;top:76px;min-width:24px;height:27px;padding:2px;font-size:10px;background:#e1eddd;border-color:#5c7d64}.cycleMarker.cancelled{top:108px;background:#f4eee7;border-style:dashed;color:#796457}.cycleDetails{padding:16px;background:var(--paper);border:1px solid var(--border);max-width:100%;font-size:12px}.cycleDetails h4{margin-top:0}.cycleDetails .actions{flex-wrap:wrap}.cycleDetails td,.cycleDetails th{padding:7px}.agreementScheduleLane .scheduleSummary{font-size:10px}

```
## `src/app/strategy-board.css`

```css
/* Strategy table: one world and one financial model, with accessible DOM cards. */
body:has(.strategyBoard) {
  background:#10181d;
}
.strategyBoard {
  --ink:#edf1ec;
  --muted:#aebcbd;
  --paper:#18242b;
  --green:#dfbc82;
  --border:#3a4b53;
  --decision:#dfbc82;
  --positive:#74d5a6;
  --asset:#87b9e8;
  --risk:#e98d91;
  --protection:#81c9d1;
  --milestone:#b69cdb;
  max-width:1800px;
  color:var(--ink);
  padding:18px 28px;
  background:#10181d;
  min-height:100vh;
}
.strategyBoard button,.strategyBoard .fileButton {
  color:var(--ink);
  background:#202d33;
  border-color:var(--border);
}
.strategyBoard button:hover,.strategyBoard .fileButton:hover {
  background:#31434c;
}
.strategyBoard button.primary,.strategyBoard button.selected {
  color:#18242b!important;
  background:var(--decision)!important;
}
.strategyBoard button:focus-visible,.strategyBoard input:focus-visible,.strategyBoard select:focus-visible,.strategyBoard [tabindex]:focus-visible {
  outline:3px solid var(--decision);
  outline-offset:3px;
}
.strategyBoard input,.strategyBoard select {
  background:#101b22;
  color:var(--ink);
  border-color:var(--border);
  color-scheme:dark;
}
.strategyBoard button:disabled {
  opacity:.55;
}
.strategyBoard header {
  padding-bottom:12px;
  gap:12px;
  align-items:flex-start;
}
.strategyBoard .brand {
  font-size:13px;
  letter-spacing:3px;
  color:var(--decision);
  min-width:145px;
  padding-top:7px;
}
.strategyBoard .brand span {
  font-size:10px;
  letter-spacing:1px;
  color:var(--muted);
}
.strategyBoard header .actions {
  justify-content:flex-end;
  flex-wrap:wrap;
  gap:5px;
}
.strategyBoard header button,.strategyBoard header .fileButton {
  font-size:11px;
  padding:6px 9px;
}
.strategyBoard .workspaceState {
  white-space:nowrap;
  font-size:10px;
  padding:7px;
  margin:0;
}
.strategyBoard .intro {
  padding:10px 0;
}
.strategyBoard .intro h1 {
  font-size:20px;
  margin:4px 0;
}
.strategyBoard .intro p {
  display:none;
}
.strategyBoard .intro small {
  font-size:9px;
  color:var(--muted);
}
.strategyBoard .intro .age strong {
  font-size:28px;
}
.strategyBoard nav[aria-label="人生模式"] {
  display:flex;
  gap:6px;
}
.strategyBoard nav button {
  padding:7px 16px;
  font-size:12px;
}
.strategyBoard .studioGrid {
  grid-template-columns:210px minmax(0,1fr) 290px;
  grid-template-areas:'hud hud hud' 'character world detail' 'hand hand hand';
  gap:14px;
  margin-top:14px;
}
.strategyBoard .studioFinances {
  grid-area:hud;
  background:#19262d;
  border:1px solid var(--border);
  border-radius:12px;
  padding:10px 14px;
  max-height:none;
}
.strategyBoard .studioFinances .metrics {
  grid-template-columns:repeat(5,minmax(0,1fr));
  gap:16px;
  margin:0;
}
.strategyBoard .studioFinances .metrics>div {
  padding:4px 12px;
  border:0;
  border-left:1px solid var(--border);
  background:none;
  box-shadow:none;
  border-radius:0;
}
.strategyBoard .studioFinances .metrics>div:first-child {
  border:0;
}
.strategyBoard .metrics small {
  color:var(--muted);
}
.strategyBoard .studioFinances .metrics strong {
  font-size:clamp(16px,1.5vw,23px);
  font-weight:500;
  color:var(--decision);
  font-variant-numeric:tabular-nums;
}
.strategyBoard .studioFinances .metrics>div:nth-child(2) strong {
  color:var(--asset);
}
.strategyBoard .studioFinances .metrics>div:nth-child(3) strong,.strategyBoard .negative {
  color:var(--risk)!important;
}
.strategyBoard .studioFinances .ledger {
  flex-direction:row;
  gap:18px;
  flex-wrap:wrap;
  font-size:11px;
  padding:8px 0;
  color:var(--muted);
}
.strategyBoard .studioFinances details {
  display:inline-block;
  vertical-align:top;
  max-width:100%;
  margin:0 18px 0 0;
  font-size:11px;
}
.strategyBoard .studioFinances details[open] {
  display:block;
  max-height:280px;
  overflow:auto;
  margin-top:12px;
}
.strategyBoard .studioSidebar {
  grid-area:character;
  background:#19262d;
  border:1px solid var(--border);
  border-radius:12px;
  max-height:350px;
  padding:14px;
  font-size:11px;
}
.strategyBoard .studioSidebar h2 {
  font-size:14px;
}
.strategyBoard .studioSidebar p {
  font-size:10px;
}
.strategyBoard .studioSidebar button {
  font-size:11px;
  padding:7px 9px;
}
.strategyBoard .studioSidebar label {
  font-size:11px;
}
.strategyBoard .itemizedFork {
  background:none;
}
.strategyBoard .studioWorld {
  grid-area:world;
  min-width:0;
  align-self:center;
}
.strategyBoard .studioWorld>h2 {
  font-size:15px;
  font-weight:500;
  color:var(--muted);
  margin:0 0 8px;
}
.strategyBoard .studioWorld .worldStage {
  border:1px solid #52615b;
  background:radial-gradient(ellipse at center,#e2e9d6,#c5d1bd);
  border-radius:14px;
  margin:0;
  min-height:0;
  aspect-ratio:2/1;
  overflow:hidden;
}
.strategyBoard .worldStage>.lifeWorld {
  height:100%;
  aspect-ratio:2/1;
}
.strategyBoard .worldHotspot {
  background:#203229eb;
  color:#f1f2e9;
  border-color:#67816a;
  font-size:9px;
  padding:5px 7px;
}
.strategyBoard .worldHotspot span {
  color:#d4bd88;
}
.strategyBoard .worldLegend {
  color:#324835;
  font-size:10px;
}
.characterPortrait {
  display:flex;
  align-items:center;
  gap:10px;
  padding:8px 0;
}
.characterPortrait svg {
  width:46px;
  height:62px;
  filter:drop-shadow(0 0 10px #dfbc8220);
}
.characterPortrait strong,.characterPortrait span {
  display:block;
}
.characterPortrait strong {
  font-size:23px;
  font-weight:500;
}
.characterPortrait small,.characterPortrait span {
  font-size:10px;
  color:var(--muted);
}
.characterStatus dl {
  margin:8px 0;
}
.characterStatus dl>div {
  display:flex;
  justify-content:space-between;
  gap:10px;
  padding:5px 0;
  border-bottom:1px solid var(--border);
  font-size:11px;
}
.characterStatus dd {
  margin:0;
  text-align:right;
}
.characterStatus dt {
  color:var(--muted);
}
.characterNote {
  color:var(--muted);
  line-height:1.7;
}
.strategyDetail {
  grid-area:detail;
  min-width:0;
  background:linear-gradient(155deg,#25353d,#19262d);
  border:1px solid #5d5749;
  border-radius:12px;
  padding:18px;
  max-height:350px;
  overflow:auto;
}
.strategyDetail h2 {
  font-size:20px;
  line-height:1.5;
  font-weight:500;
  margin:8px 0 12px;
}
.strategyDetail p,.strategyDetail li,.strategyDetail dd {
  font-size:12px;
  line-height:1.9;
  color:#c6d1cf;
}
.strategyDetail ol {
  padding-left:20px;
}
.strategyDetail small {
  font-size:9px;
  letter-spacing:2px;
  color:var(--decision);
}
.strategyDetail dt {
  color:var(--decision);
  font-size:10px;
  margin-top:12px;
}
.strategyDetail dd {
  margin:4px 0;
}
.detailCategory {
  color:var(--decision);
  font-size:10px;
  display:flex;
  gap:8px;
  align-items:center;
}
.detailCategory>span {
  font-size:25px;
}
.detailCompass {
  font-size:45px;
  color:var(--decision);
  display:block;
  margin-bottom:12px;
}
.strategyDetail .previewNotice {
  font-size:10px;
  color:var(--muted);
  border-top:1px solid var(--border);
  padding-top:10px;
}
.strategyDetail button {
  font-size:11px;
  margin:4px 6px 0 0;
  padding:8px 12px;
}
.strategyHand {
  grid-area:hand;
  min-width:0;
  background:#16232a;
  border-top:1px solid #657061;
  border-bottom:1px solid var(--border);
  padding:12px 14px 14px;
  border-radius:0 0 14px 14px;
}
.handToolbar {
  display:flex;
  align-items:center;
  gap:16px;
  margin-bottom:12px;
  flex-wrap:wrap;
}
.handToolbar h2 {
  font-size:16px;
  font-weight:500;
  margin:3px 0;
}
.handToolbar small {
  font-size:8px;
  letter-spacing:2px;
  color:var(--decision);
}
.handToolbar label {
  font-size:10px;
  margin:0;
  display:flex;
  align-items:center;
  gap:8px;
}
.handToolbar input,.handToolbar select {
  padding:6px 9px;
  font-size:11px;
  max-width:220px;
}
.handToolbar>span {
  font-size:10px;
  color:var(--muted);
  margin-left:auto;
}
.handCards {
  display:flex;
  gap:12px;
  overflow-x:auto;
  overflow-y:hidden;
  padding:6px 4px 12px;
  scroll-padding:6px;
  scrollbar-color:#637770 #16232a;
}
.strategyBoard .strategyCard {
  position:relative;
  flex:0 0 185px;
  min-width:0;
  min-height:196px;
  border-radius:9px;
  border-color:#5b655f;
  background:linear-gradient(155deg,#34494a,#1c2d33 68%);
  padding:12px;
  text-align:left;
  display:flex;
  flex-direction:column;
  gap:8px;
  transition:transform 140ms ease,border-color 140ms ease;
}
.strategyBoard .strategyCard:hover {
  transform:translateY(-4px);
  border-color:var(--decision);
  background:linear-gradient(155deg,#415952,#243840);
}
.strategyBoard .strategyCard.isSelected {
  border-color:var(--decision);
  box-shadow:inset 0 0 0 1px var(--decision);
}
.cardIndex {
  font-size:9px;
  color:#c0cfca;
  letter-spacing:1px;
}
.cardArtwork {
  font-family:Georgia,serif;
  font-size:36px;
  color:var(--decision);
  height:44px;
  line-height:44px;
  text-align:center;
  background:radial-gradient(ellipse,#dfbc8215,transparent);
  border-bottom:1px solid #78816a44;
}
.strategyCard[data-category="醫療與保障"] .cardArtwork {
  color:var(--protection);
}
.strategyCard[data-category="投資與環境"] .cardArtwork {
  color:var(--asset);
}
.strategyCard[data-category="退休"] .cardArtwork {
  color:var(--milestone);
}
.strategyCard strong {
  font-size:14px;
  font-weight:500;
}
.cardEffect {
  font-size:11px;
  line-height:1.65;
  color:#c0cfca;
}
.cardAvailability {
  font-size:10px;
  margin-top:auto;
  padding-top:7px;
  border-top:1px solid #78816a44;
  color:var(--positive);
}
.cardAvailability.unavailable {
  color:var(--risk);
}
.handEmpty {
  font-size:12px;
  color:var(--muted);
}
.strategyBoard .playbackBar {
  padding:14px 0;
  font-size:11px;
  gap:10px;
}
.strategyBoard .playbackBar button {
  padding:7px 10px;
  font-size:11px;
}
.strategyBoard .eventTimeline {
  background:#19262d;
  border-color:var(--border);
}
.strategyBoard .trackLane {
  background-color:#19262d;
  border-color:var(--border);
}
.strategyBoard .trackLabel,.strategyBoard .trackRuler {
  background:#19262d;
  color:#d7e1d9;
}
.strategyBoard .trackCard,.strategyBoard .scheduleSummary {
  background:#263b40;
  color:var(--ink);
  border-color:#586e69;
}
.strategyBoard .trackCard span {
  color:#c1cfcc;
}
.strategyBoard .cycleMarker {
  background:#244738;
  color:#d6efdc;
}
.strategyBoard .cycleMarker.cancelled {
  background:#493c35;
  color:#f3ccb4;
}
.strategyBoard .comparisons article {
  background:#1e2f36;
  border-color:var(--border);
}
.strategyBoard .comparisons .metrics>div {
  background:#263b40;
  border-color:var(--border);
}
.strategyBoard .warning {
  background:#382c2b;
  color:#f4d1c8;
  border-color:#94645e;
}
.strategyBoard .editor {
  background:#070d12b8;
  backdrop-filter:blur(4px);
}
.strategyBoard .editor>div {
  border:1px solid var(--border);
  color:var(--ink);
}
.strategyBoard .editor fieldset,.strategyBoard .libraryPanel article,.strategyBoard .familyOverview li {
  background:#202d33;
  border-color:var(--border);
}
.strategyBoard .familyCompare>section,.strategyBoard .impactPreview,.strategyBoard .reviewChoice {
  background:#202d33;
  color:var(--ink);
  border-color:var(--border);
}
.strategyBoard[data-event-editor=true]>.editor {
  justify-content:flex-end;
  align-items:stretch;
  padding:0;
}
.strategyBoard[data-event-editor=true]>.editor>div {
  width:min(780px,100vw);
  max-height:100vh;
  height:100%;
  border-radius:16px 0 0 16px;
  overflow:auto;
  box-shadow:-30px 0 80px #0008;
}
.strategyBoard footer p[role=status] {
  background:#24353ef2;
  color:var(--ink);
  border-color:var(--border);
}
.strategyBoard footer small {
  color:var(--muted);
}
.strategyBoard .tableScroll,.strategyBoard .familyTableScroll {
  border-color:var(--border);
}
@media(prefers-reduced-motion:reduce) {
  .strategyBoard .strategyCard {
    transition:none;
  }
  .strategyBoard .strategyCard:hover {
    transform:none;
  }
}
@media(min-width:1600px) {
  .strategyBoard .studioGrid {
    grid-template-columns:230px minmax(0,1fr) 320px;
  }
  .strategyBoard .studioSidebar,.strategyBoard .strategyDetail {
    max-height:420px;
  }
}
@media(max-width:1100px) {
  .strategyBoard .studioGrid {
    grid-template-columns:180px minmax(0,1fr);
    grid-template-areas:'hud hud' 'character world' 'detail detail' 'hand hand';
  }
  .strategyBoard .strategyDetail {
    max-height:260px;
  }
  .strategyBoard .studioFinances {
    grid-column:auto;
  }
}
@media(max-width:700px) {
  .strategyBoard {
    padding:14px;
  }
  .strategyBoard header {
    flex-wrap:wrap;
  }
  .strategyBoard .workspaceState {
    margin-left:auto;
  }
  .strategyBoard header .actions {
    justify-content:flex-start;
  }
  .strategyBoard .studioGrid {
    grid-template-columns:minmax(0,1fr);
    grid-template-areas:'hud' 'world' 'character' 'detail' 'hand';
  }
  .strategyBoard .studioFinances .metrics {
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:10px;
  }
  .strategyBoard .studioFinances .metrics>div {
    padding:4px;
    border:0;
  }
  .strategyBoard .studioFinances .ledger {
    gap:8px;
  }
  .strategyBoard .studioSidebar {
    max-height:320px;
  }
  .strategyBoard .strategyDetail {
    max-height:320px;
  }
  .strategyBoard .handToolbar {
    gap:8px;
  }
  .strategyBoard .handToolbar label {
    flex-wrap:wrap;
  }
  .strategyBoard .handToolbar input {
    max-width:170px;
  }
  .strategyBoard .handToolbar>span {
    margin-left:0;
  }
  .strategyBoard .worldHotspot {
    font-size:8px;
    padding:4px;
  }
  .strategyBoard .strategyCard {
    flex-basis:170px;
  }
  .strategyBoard[data-event-editor=true]>.editor>div {
    border-radius:0;
  }
  .strategyBoard .intro h1 {
    font-size:18px;
  }
}
.strategyBoard input:not([type=checkbox]):not([type=range]):not([type=file]),.strategyBoard select {
  background:#101b22;
  color:var(--ink);
  border-color:var(--border);
}
.strategyBoard .gapPreview,.strategyBoard .gapFollowUp,.strategyBoard .memoirEntries>li,.strategyBoard .initialDetails,.strategyBoard .avatarSettings,.strategyBoard .itemizedGroups section,.strategyBoard .newCardPalette {
  background:#202d33;
  color:var(--ink);
  border-color:var(--border);
}
.strategyBoard .libraryGrid article {
  background:#202d33;
  color:var(--ink);
  border-color:var(--border);
}
.strategyBoard .worldAvatarLabel {
  background:#203229ed;
  color:#f1f2e9;
  border-color:#67816a;
}
.strategyBoard .intro {
  position:static;
  min-height:42px;
  padding:6px 0;
}
.strategyBoard .intro>div:first-child {
  display:block;
}
.strategyBoard .studioFinances summary {
  margin:5px 0;
}
.strategyBoard .metrics strong {
  margin-top:4px;
  line-height:1.3;
}
.strategyBoard .studioFinances .ledger {
  padding:6px 0;
}
.strategyBoard .studioWorld .worldStage {
  width:100%;
  height:auto;
  aspect-ratio:2/1;
}
.strategyBoard .worldStage>.lifeWorld {
  width:100%;
  height:100%;
  margin:0;
}
.strategyBoard .handToolbar label {
  white-space:nowrap;
  flex:0 0 auto;
}
@media(min-width:1101px) {
  .strategyBoard {
    padding-bottom:112px;
  }
  .strategyBoard .playbackBar {
    position:fixed;
    bottom:0;
    left:50%;
    transform:translateX(-50%);
    width:calc(100% - 56px);
    max-width:1744px;
    z-index:4;
    background:#18272ff5;
    border:1px solid #526159;
    border-bottom:0;
    border-radius:12px 12px 0 0;
    padding:10px 14px;
    box-shadow:0 -12px 30px #0004;
  }
  .strategyBoard footer p[role=status] {
    bottom:105px;
  }
  .strategyBoard .intro {
    min-height:36px;
    padding:5px 0;
  }
  .strategyBoard .intro>div:first-child>small {
    display:none;
  }
  .strategyBoard .intro h1 {
    margin:0;
    font-size:18px;
  }
  .strategyBoard .intro .age {
    display:flex;
    align-items:baseline;
    gap:6px;
  }
  .strategyBoard .intro .age small {
    display:inline-block;
  }
}
.strategyBoard[data-reduced-motion=true] .strategyCard {
  transition:none;
}
.strategyBoard[data-reduced-motion=true] .strategyCard:hover {
  transform:none;
}

/* Keep a card title visible above the persistent desktop controls. */
@media(min-width:1101px) {
  .strategyBoard { --scene-height:clamp(200px,25vh,300px); }
  .strategyBoard .studioWorld .worldStage { width:100%;height:var(--scene-height);aspect-ratio:auto; }
  .strategyBoard .worldStage>.lifeWorld { width:min(100%,clamp(400px,50vh,600px));height:100%;margin:auto; }
  .strategyBoard .studioSidebar,.strategyBoard .strategyDetail { max-height:calc(var(--scene-height) + 24px); }
  .strategyBoard .playbackBar { background:#18272f; }
  .strategyBoard footer p[role=status] { left:auto;right:42px;transform:none;max-width:260px;pointer-events:none; }
}
@media(min-width:1101px) and (max-width:1440px) {
  .strategyBoard .studioGrid { gap:10px; }
  .strategyBoard .studioFinances { padding:6px 14px; }
  .strategyBoard .studioFinances .ledger { padding:4px 0; }
  .strategyBoard .studioFinances summary { margin:3px 0; }
}
.strategyBoard .libraryFilters button[aria-pressed=true] {
  color:#18242b;
}
.baselineSource { overflow-wrap:anywhere;font-size:11px;color:var(--muted); }
.baselinePanel select { max-width:100%; }
.baselineOptIn { display:flex;align-items:center;gap:8px; }
.baselineOptIn input[type=checkbox] { width:auto; }

```
