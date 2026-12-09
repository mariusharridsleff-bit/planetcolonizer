<script lang="ts">
  import { act, g, goTo, ui, type BuyAmount } from '../game.svelte';
  import { BALANCE, NAME_RULES, BUILD_GROUPS, BUILDINGS, CLICK_ACTIONS, DEPOSIT_KINDS, DEPOSIT_RULES, DEPOSITS, REGIONS, RESOURCES, SPOOL_EXTRUDER, BUILDING_ART, TECHS, TERRAFORM, type BuildingId, type ResourceId } from '../../data';
  import {
    cometBlocker,
    buildShieldSection,
    nextShieldTech,
    shieldBlocker,
    launchComet,
    terraformDone,
    terraformMissing,
    REPAIR_COST, buildBlocker, buildMany, buildableTypes, currentBase, efficiencyOf, idleColonists,
    isBuildingUnlocked, isTechDone, maxBuildable, missingResources, overdrive, repairBuilding,
    roomFor, setWorkers, toggleBuilding, travelTo, upgradeBuilding, upgradeCost, upgradeExtraBeds, upgradeMany,
    bedsAt, buildingCost, upgradeBoost, bulkCost, domeCapacity, plannedBeds, countOnBase,
    canSurvey, depositFactor, depositLeft, depositStatus, isRoverBusy, launchSurvey, surveySeconds, surveyTarget,
    buyExtruder, extruderCost, canRenameBase, renameBase, baseNameProblem, suggestName, howToMake, isRuleOn, isRuleUnlocked, setAutomationRule, setSpareInputsFor, canSpareInputs, makeTarget, type MakeHint, extruderKgPerSpool, setGroupEnabled, powerDraw, toolShare, domeTier, nextDomeTier, domeTierMissingTechs, expandDome, turnOnAll, type PlacedBuilding, isExtruderUnlocked, toggleExtruder,
    queueBuild, unqueueBuild,
  } from '../../core';
  import { costText, notEnoughText, num, terraformGainText, terraformNeedText } from '../format';
  import BuildingArt from '../art/BuildingArt.svelte';
  import BaseScene from '../art/BaseScene.svelte';
  import { isBaseSceneOn, setBaseScene } from '../prefs';
  import { artStateOf, artTypeOf, printProgress, stackArtState } from '../art/artState';
  import { eventPoint, floatText, sfx, shake } from '../feedback';

  let s = $derived(g.s);
  let base = $derived(currentBase(s));
  let region = $derived(REGIONS.find((r) => r.id === base.regionId));
  let capacity = $derived(domeCapacity(s, base));
  let kinds = $derived(DEPOSIT_KINDS.filter((k) => (base.deposits?.[k]?.size ?? 0) > 0));
  let types = $derived(buildableTypes(s));
  let power = $derived(g.t?.power[base.id]);
  let showBuild = $state(false);
  let now = $state(performance.now());
  let cardsEl: HTMLDivElement | undefined = $state();

  /** Renaming (Marius, 08.12): a pencil by the name once the Pressure Dome stands. */
  let renaming = $state(false);
  let nameDraft = $state('');
  let nameError = $state('');
  function startRename() {
    nameDraft = base.name;
    nameError = '';
    nameSuggestion = '';
    renaming = true;
  }
  let nameSuggestion = $state('');
  function saveRename() {
    if (nameDraft.trim() === base.name) return void (renaming = false);
    const problem = baseNameProblem(g.s, base.id, nameDraft);
    const kept = !problem && act((st) => renameBase(st, base.id, nameDraft) !== null);
    if (!kept) {
      nameSuggestion = '';
      if (problem === 'notAllowed') {
        // Marius, 09.12: a neutral message and a clean Mars name to use instead.
        nameError = 'Name not allowed.';
        nameSuggestion = suggestName(Date.now(), g.s.bases.map((b) => b.name));
      } else nameError = problem === 'taken' ? 'Another base has that name' : 'Give it a name';
      return;
    }
    renaming = false;
    nameError = '';
    nameSuggestion = '';
    sfx.build();
  }
  function useSuggestion() {
    nameDraft = nameSuggestion;
    nameError = '';
    nameSuggestion = '';
  }
  function onNameKey(e: KeyboardEvent) {
    if (e.key === 'Enter') saveRename();
    else if (e.key === 'Escape') renaming = false;
  }
  function focusSelect(el: HTMLInputElement) {
    el.focus();
    el.select();
  }

  const BLOCKER_TEXT = { locked: 'Locked', unique: 'Already built', housing: 'The dome is full', deposit: 'No deposit for it here' } as const;
  const AMOUNTS: BuyAmount[] = [...BALANCE.buyAmounts, 'max'];

  /**
   * Compact stacks (Marius, 02.12): every type is one row with its total; click it to open the cards.
   * Stacks start closed; a single building is just its card. The choice is kept while the page is open.
   */
  let toggled = $state<Partial<Record<BuildingId, boolean>>>({});
  /** The building opened from the scene (or a stack's drawing); null shows the whole base. */
  let selected = $state<BuildingId | null>(null);
  let sceneOn = $state(isBaseSceneOn());
  let lastBase = '';
  $effect(() => {
    if (base.id !== lastBase) selected = null;
    lastBase = base.id;
  });
  // A building icon clicked on the planet opens its close-up once the base is on screen.
  let openedAt = 0;
  $effect(() => {
    const o = $ui.openBuilding;
    if (!o || o.at === openedAt || o.baseId !== base.id) return;
    openedAt = o.at;
    lastBase = base.id;
    if (base.buildings.some((b) => b.type === o.type)) select(o.type);
  });
  function select(type: BuildingId) {
    selected = type;
    toggled[type] = true;
    if (!sceneOn) toggleScene();
  }
  function toggleScene() {
    sceneOn = !sceneOn;
    setBaseScene(sceneOn);
  }
  const isOpen = (type: BuildingId, n: number) => toggled[type] ?? n === 1;
  const toggle = (type: BuildingId, n: number) => (toggled[type] = !isOpen(type, n));

  // Alerts flash the buildings they point at, and open their stack.
  $effect(() => {
    const h = $ui.highlight;
    if (!h) return;
    selected = null;
    for (const b of base.buildings) {
      if (b.uid === h.uid || BUILDINGS[b.type].category === h.category) toggled[b.type] = true;
    }
    now = performance.now();
    const t = setInterval(() => (now = performance.now()), 250);
    setTimeout(() => cardsEl?.querySelector('.flash')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
    return () => clearInterval(t);
  });
  function flashing(uid: number, category: string): boolean {
    const h = $ui.highlight;
    return !!h && h.until > now && (h.uid === uid || h.category === category);
  }

  function io(amounts: Partial<Record<ResourceId, number>> | undefined, eff: number) {
    if (!amounts) return '';
    return (Object.entries(amounts) as [ResourceId, number][])
      .map(([id, n]) => `${num(n * eff, 2)}${RESOURCES[id].unit ? ' ' + RESOURCES[id].unit : ''} ${RESOURCES[id].name}`)
      .join(', ');
  }

  /** What one press of a build option does with the chosen ×amount. */
  function buyPlan(id: BuildingId): { n: number; cost: ReturnType<typeof buildingCost>; problem: string | null; missing: ResourceId[] } {
    const blocker = buildBlocker(s, base, id);
    if (blocker && blocker !== 'cost') return { n: 0, cost: buildingCost(s, base, id), problem: BLOCKER_TEXT[blocker], missing: [] };
    const amount = $ui.buyAmount;
    if (amount === 'max') {
      const n = maxBuildable(s, base, id);
      if (n > 0) return { n, cost: bulkCost(s, base, id, n), problem: null, missing: [] };
      const next = buildingCost(s, base, id);
      const missing = missingResources(s, next);
      return { n: 0, cost: next, problem: notEnoughText(missing), missing };
    }
    const room = roomFor(s, base, id);
    const cost = bulkCost(s, base, id, amount);
    if (room < amount) return { n: 0, cost, problem: `The dome has beds for only ${room} more`, missing: [] };
    const missing = missingResources(s, cost);
    return { n: missing.length ? 0 : amount, cost, problem: missing.length ? notEnoughText(missing) : null, missing };
  }

  /**
   * Shortage hints (Marius, 08.12): for each missing material, what to print (or research) for more,
   * as a button that jumps there. Leaves out the building itself (a Glass Kiln short of Glass).
   */
  function makeHints(missing: ResourceId[], self?: BuildingId): MakeHint[] {
    return missing.map((r) => howToMake(s, r, base)).filter((h): h is MakeHint => !!h && h.build !== self);
  }
  const hintLabel = (h: MakeHint) =>
    `${h.resource === 'spool' ? 'Spools' : RESOURCES[h.resource].name}: ${h.build ? (h.resource === 'spool' && h.build === 'regolithScraper' ? SPOOL_EXTRUDER.name : BUILDINGS[h.build].name) + ' ›' : h.research ? 'research ' + TECHS[h.research].name + ' ›' : CLICK_ACTIONS[h.click!].name + ' by hand'}`;

  /** The build menu in categories (Marius, 08.12), in the order of BUILD_GROUPS. */
  let menuGroups = $derived(
    BUILD_GROUPS.map((gr) => ({ name: gr.name, ids: types.filter((id) => gr.categories.includes(BUILDINGS[id].category)) })).filter((gr) => gr.ids.length > 0),
  );
  /** Building stacks follow the same order as the build menu. */
  const CATEGORY_ORDER = ['core', ...BUILD_GROUPS.flatMap((gr) => gr.categories), 'decoration'];

  // A shortage hint opens the build menu on the building it names and flashes it.
  let focusType = $state<BuildingId | null>(null);
  let focusAt = 0;
  let menuEl: HTMLDivElement | undefined = $state();
  $effect(() => {
    const f = $ui.buildFocus;
    if (!f || f.at === focusAt) return;
    focusAt = f.at;
    showBuild = true;
    selected = null;
    focusType = f.type;
    setTimeout(() => menuEl?.querySelector(`[data-build="${f.type}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
    const t = setTimeout(() => (focusType = null), 4000);
    return () => clearTimeout(t);
  });

  const artState = (b: PlacedBuilding) =>
    artStateOf(b, base, g.t?.day ?? true, efficiencyOf(b, 1, s.currentBaseId === base.id, upgradeBoost(s, b.type)));

  function fail(e: MouseEvent) {
    shake(e.currentTarget as Element);
    sfx.fail();
  }

  /** Print Scheduler (Marius, 08.12): a building you cannot pay for yet can be put in the build queue. */
  let canQueue = $derived(isTechDone(s, 'printScheduler'));
  function queueable(id: BuildingId): boolean {
    const blocker = buildBlocker(s, base, id);
    if (!canQueue || !(blocker === null || blocker === 'cost' || blocker === 'housing')) return false;
    const q = base.queue ?? [];
    return q.some((e) => e.type === id) || q.length < BALANCE.buildQueue.maxTypes;
  }

  function onBuild(id: BuildingId, e: MouseEvent) {
    const plan = buyPlan(id);
    if (plan.n === 0 && queueable(id)) {
      const want = $ui.buyAmount === 'max' ? BALANCE.buildQueue.maxPress : $ui.buyAmount;
      const n = act((st) => queueBuild(st, base.id, id, want));
      if (n === 0) return fail(e);
      const p = eventPoint(e);
      floatText(p.x, p.y, `Queued ${n > 1 ? n + '× ' : ''}${BUILDINGS[id].name}`);
      sfx.toggle();
      return;
    }
    if (plan.n === 0) return fail(e);
    const n = act((st) => buildMany(st, base.id, id, plan.n));
    if (n === 0) return fail(e);
    const p = eventPoint(e);
    floatText(p.x, p.y, `Printing ${n > 1 ? n + '× ' : ''}${BUILDINGS[id].name}`);
    sfx.build();
  }

  function upgradeProblem(type: BuildingId, to: BuildingId): string | null {
    const missing = missingResources(s, upgradeCost(type, to));
    if (missing.length) return notEnoughText(missing);
    const extra = upgradeExtraBeds(type, to);
    if (extra && plannedBeds(base) + extra > capacity) return `The dome is full (${capacity} beds)`;
    return null;
  }

  function onUpgrade(uid: number, problem: string | null, e: MouseEvent) {
    if (problem || !act((st) => upgradeBuilding(st, uid))) return fail(e);
    sfx.build();
  }

  /** A stack's "Upgrade all": as many as can be paid for and fit in the dome. */
  function onUpgradeAll(type: BuildingId, to: BuildingId, e: MouseEvent) {
    const n = act((st) => upgradeMany(st, base.id, type));
    if (!n) return fail(e);
    const p = eventPoint(e);
    floatText(p.x, p.y, `Upgrading ${n}× → ${BUILDINGS[to].name}`);
    sfx.build();
  }

  /** Buildings of the same type stack into one group, in the order they were built. */
  let groups = $derived.by(() => {
    const map = new Map<BuildingId, PlacedBuilding[]>();
    for (const b of base.buildings) {
      const list = map.get(b.type) ?? [];
      list.push(b);
      map.set(b.type, list);
    }
    const rank = (type: BuildingId) => CATEGORY_ORDER.indexOf(BUILDINGS[type].category);
    return [...map].map(([type, list]) => ({ type, list })).sort((a, b) => rank(a.type) - rank(b.type));
  });

  /** Share of this base's workers with Iron Tools, worked out once (not once per building). */
  let tools = $derived(toolShare(s, base));

  /** What a stack makes right now, summed over the buildings that are running. */
  function groupTotal(list: PlacedBuilding[]): string {
    const here = s.currentBaseId === base.id;
    const running = list.filter((b) => b.status === 'active' && b.enabled && b.powered && !b.broken);
    const out: Partial<Record<ResourceId, number>> = {};
    let spools = 0;
    let kw = 0;
    let beds = 0;
    let kj = 0;
    let serves = 0;
    for (const b of list) {
      const def = BUILDINGS[b.type];
      if (b.status === 'active') beds += def.beds ?? 0;
      if (b.status === 'active') kj += def.batteryKj ?? 0;
    }
    for (const b of running) {
      const def = BUILDINGS[b.type];
      const eff = efficiencyOf(b, 1, here, upgradeBoost(s, b.type));
      kw += def.powerKw > 0 ? def.powerKw * (def.solar && !g.t?.day ? 0 : 1) : -powerDraw(s, base, b, tools);
      if (b.extruder && b.extruderOn) spools += ((def.outputs?.regolith ?? 0) * eff) / extruderKgPerSpool(s);
      else for (const [id, n] of Object.entries(def.outputs ?? {}) as [ResourceId, number][]) out[id] = (out[id] ?? 0) + n * eff;
      if (def.serves) serves += def.serves * eff;
    }
    const parts = (Object.entries(out) as [ResourceId, number][]).map(([id, n]) => `${num(n, 2)}${RESOURCES[id].unit ? ' ' + RESOURCES[id].unit : ''} ${RESOURCES[id].name}/s`);
    if (spools) parts.push(`${num(spools * 60, 1)} Spools/min`);
    if (beds) parts.push(`${beds} beds`);
    if (serves) parts.push(`serves ${num(serves)} colonists`);
    if (kj) parts.push(`${num(kj)} kJ storage`);
    if (kw) parts.push(`${kw > 0 ? '+' : '−'}${num(Math.abs(kw), 1)} kW`);
    parts.push(`${running.length} of ${list.length} running`);
    return 'Total: ' + parts.join(' · ');
  }

  function onExpandDome(e: MouseEvent) {
    if (!act((st) => expandDome(st, base.id))) return fail(e);
    const p = eventPoint(e);
    floatText(p.x, p.y, 'Expanding the dome');
    sfx.build();
  }

  function onTurnOnAll(e: MouseEvent) {
    const n = act((st) => turnOnAll(st, base.id));
    const p = eventPoint(e);
    floatText(p.x, p.y, n ? `${n} switched on` : 'Everything is on');
    if (n) sfx.build();
  }

  function onExtruder(uid: number, e: MouseEvent) {
    if (!act((st) => buyExtruder(st, uid))) return fail(e);
    const p = eventPoint(e);
    floatText(p.x, p.y, SPOOL_EXTRUDER.name);
    sfx.build();
  }

  function onRepair(uid: number, e: MouseEvent) {
    if (!act((st) => repairBuilding(st, uid))) return fail(e);
    const p = eventPoint(e);
    floatText(p.x, p.y, 'Repaired');
    sfx.build();
  }
</script>

  <!-- Spare the inputs (Marius, 08.12): one switch per stack, under the main Auto-pause switch. -->
  {#snippet autoSwitch(type: BuildingId)}
    {#if isRuleUnlocked(s, 'spareInputs') && canSpareInputs(type)}
      {@const mine = !(s.automation.spareOff ?? []).includes(type)}
      <button class="auto-one" class:on={mine && isRuleOn(s, 'spareInputs')} class:master-off={!isRuleOn(s, 'spareInputs')}
        title={isRuleOn(s, 'spareInputs') ? `Auto-pause for ${BUILDINGS[type].name}: pauses a minute when its input runs low and there is plenty of what it makes.` : 'Auto-pause is off for every base (switch at the top).'}
        onclick={() => act((st) => setSpareInputsFor(st, type, !mine))}>Auto-pause {mine ? 'on' : 'off'}</button>
    {/if}
  {/snippet}

  {#snippet card(b: PlacedBuilding)}
    {@const def = BUILDINGS[b.type]}
    {@const eff = efficiencyOf(b, 1, s.currentBaseId === base.id, upgradeBoost(s, b.type))}
    {@const up = def.upgradesTo}
    <article class="card" class:off={!b.enabled || (b.status === 'active' && !b.powered)} class:broken={b.broken}
      class:flash={flashing(b.uid, def.category)}>
      <div class="row">
        <button class="thumb" title="Open in the scene" onclick={() => select(b.type)}><BuildingArt art={BUILDING_ART[artTypeOf(b)]} category={def.category} state={artState(b)} progress={printProgress(b)} label={def.name} still /></button>
        <strong class="grow">{def.name}</strong>
        <span class={`tag cat-${def.category}`}>{def.category}</span>
      </div>
      {#if b.status !== 'active'}
        <div class="status">{b.status === 'printing' ? 'Printing' : 'Upgrading'}… {Math.ceil(b.timer)} s</div>
      {:else}
        {#if b.extruder && b.extruderOn}<div class="io">{num((def.outputs?.regolith ?? 0) * eff, 2)} kg Regolith/s → Spools (1 per {extruderKgPerSpool(s)} kg)</div>
        {:else if def.outputs}<div class="io">{def.inputs ? io(def.inputs, eff) + ' → ' : ''}{io(def.outputs, eff)} /s</div>{/if}
        {#if def.terraform}
          {@const waits = terraformMissing(s, def)}
          <div class="io">{def.inputs ? io(def.inputs, eff) + ' → ' : ''}{terraformGainText(def.terraform)} per hour</div>
          {#if terraformDone(s, def)}<div class="status">✓ Its meters are at the goal</div>
          {:else if waits.length}<div class="status warn">Waits for {terraformNeedText(waits, def.terraformNeeds ?? {})}</div>{/if}
        {/if}
        {#if def.cometLauncher}
          {@const why = cometBlocker(s, base.id)}
          <div class="io">
            <button class="repair" disabled={why !== null} onclick={() => act((st) => launchComet(st, base.id, Date.now()))}>☄ Launch an ice comet ({costText(TERRAFORM.comet.cost)})</button>
            {#if why === 'inFlight'}<span class="dim"> one on its way</span>{/if}
          </div>
        {/if}
        {#if def.shieldUplink}
          {@const why = shieldBlocker(s, base.id)}
          <div class="io">L1 Magnetic Shield: {s.shield.sections} of {TERRAFORM.shield.sections} sections{s.shield.building ? ` · next in ${Math.ceil(s.shield.building.remaining / 60)} min` : ''}</div>
          {#if why !== 'done'}
            <div class="io">
              <button class="repair" disabled={why !== null} onclick={() => act((st) => buildShieldSection(st, base.id, Date.now()))}>Launch section {s.shield.sections + 1} ({costText(TERRAFORM.shield.cost)})</button>
              {#if why === 'research'}<span class="dim"> needs {TECHS[nextShieldTech(s)!].name}</span>{/if}
            </div>
          {/if}
        {/if}
        {#if def.rpPerWorker}<div class="io">{num((b.workers + (s.currentBaseId === base.id ? 1 : 0)) * def.rpPerWorker)} RP/s</div>{/if}
        {#if def.beds}<div class="io">{def.beds} beds</div>{/if}
        {#if def.serves}<div class="io" title={b.workers === 0 ? 'Amenities need staff: put colonists to work here.' : ''}>Serves {num(Math.round(def.serves * eff))} colonists{b.workers === 0 ? ' · needs staff' : ''}</div>{/if}
        {#if def.powerKw > 0}<div class="io">+{def.powerKw} kW{def.solar ? ' (daylight)' : ''}</div>
        {:else if def.powerKw < 0}<div class="io">−{num(powerDraw(s, base, b, tools), 2)} kW{def.workerSlots ? ` at ${Math.round(eff * 100)} %` : ''}</div>{/if}
        {#if b.pausedUntil !== undefined && !b.enabled}<div class="status" title="Spare the inputs (Process Control): back on by itself, or switch it on now.">⏸ Paused to spare {Object.keys(def.inputs ?? {}).map((r) => RESOURCES[r as ResourceId].name).join(' and ')} · {Math.max(0, Math.ceil(b.pausedUntil - s.simSeconds))} s</div>{/if}
        {#if b.broken}<div class="status warn">⚠ Broken by an Equipment Fault</div>
        {:else if !b.powered && b.enabled}<div class="status warn">No power</div>{/if}
      {/if}
      <div class="controls">
        {#if b.broken}
          {@const missing = missingResources(s, REPAIR_COST)}
          <button class="repair" onclick={(e) => onRepair(b.uid, e)}>Repair ({costText(REPAIR_COST)})</button>
          {#if missing.length}<span class="not-enough">{notEnoughText(missing)}</span>{/if}
        {/if}
        {#if def.workerSlots > 0}
          <span class="workers" data-tip="workers">
            <button onclick={() => act((st) => setWorkers(st, b.uid, b.workers - 1))}>−</button>
            {b.workers}/{def.workerSlots}
            <button onclick={() => act((st) => setWorkers(st, b.uid, b.workers + 1))}>+</button>
          </span>
          <span class="eff">{Math.round(eff * 100)} %</span>
        {/if}
        {#if b.type !== 'escapeCapsule' && def.powerKw < 0}
          <button onclick={() => act((st) => toggleBuilding(st, b.uid))}>{b.enabled ? 'On' : 'Off'}</button>
        {/if}
        {#if countOnBase(base, b.type) === 1}{@render autoSwitch(b.type)}{/if}
        {#if isTechDone(s, 'overdrive') && def.workerSlots > 0 && b.status === 'active'}
          <button data-tip="overdrive" disabled={b.boostCooldown > 0} onclick={() => act((st) => overdrive(st, b.uid))}>
            {b.boost > 0 ? `⚡ ${Math.ceil(b.boost)} s` : b.boostCooldown > 0 ? `${Math.ceil(b.boostCooldown)} s` : 'Overdrive'}
          </button>
        {/if}
        {#if b.type === SPOOL_EXTRUDER.building && b.status === 'active'}
          {#if b.extruder}
            <button class:on={b.extruderOn} title={SPOOL_EXTRUDER.description} onclick={() => act((st) => toggleExtruder(st, b.uid))}>
              Spools: {b.extruderOn ? 'On' : 'Off'}
            </button>
            {#if b.extruderOn}<span class="eff">{Math.floor(((b.extruderKg ?? 0) / extruderKgPerSpool(s)) * 100)} % to next Spool</span>{/if}
          {:else if isExtruderUnlocked(s)}
            {@const missing = missingResources(s, extruderCost())}
            <button class:short={missing.length > 0} title={SPOOL_EXTRUDER.description} onclick={(e) => onExtruder(b.uid, e)}>+ {SPOOL_EXTRUDER.name}</button>
            <small class="cost">{costText(extruderCost())}</small>
            {#if missing.length}<span class="not-enough">{notEnoughText(missing)}</span>{/if}
          {/if}
        {/if}
        {#if up && isBuildingUnlocked(s, up) && b.status === 'active'}
          {@const problem = upgradeProblem(b.type, up)}
          <button data-tip="upgrade" class:short={!!problem} onclick={(e) => onUpgrade(b.uid, problem, e)}>Upgrade → {BUILDINGS[up].name}</button>
          <small class="cost">{costText(upgradeCost(b.type, up))}</small>
          {#if problem}<span class="not-enough">{problem}</span>{/if}
        {/if}
      </div>
    </article>
  {/snippet}

<section class="dash">
  <div class="scene-wrap">
    {#if sceneOn && selected && groups.some((gr) => gr.type === selected)}
      {@const sel = groups.find((gr) => gr.type === selected)!}
      {@const sdef = BUILDINGS[sel.type]}
      <div class="closeup">
        <div class="closeup-art">
          <BuildingArt art={BUILDING_ART[sel.type]} category={sdef.category} state={stackArtState(sel.list.map(artState))}
            progress={Math.min(...sel.list.map(printProgress))} label={sdef.name} />
        </div>
        <div class="closeup-text">
          <button class="back" onclick={() => (selected = null)}>← {base.name}</button>
          <div class="eyebrow">{sdef.category}</div>
          <h3>{sdef.name}{sel.list.length > 1 ? ` ×${sel.list.length}` : ''}</h3>
          <p>{sdef.description}</p>
          <span class="total">{groupTotal(sel.list)}</span>
        </div>
      </div>
    {:else if sceneOn}
      <BaseScene {base} onselect={select} flash={(t) => flashing(-1, BUILDINGS[t].category) || base.buildings.some((b) => b.type === t && flashing(b.uid, ''))} />
    {/if}
    <button class="fold" title={sceneOn ? 'Hide the base scene' : 'Show the base scene'} onclick={toggleScene}>{sceneOn ? '▴ Scene' : '▾ Scene'}</button>
  </div>
  <header>
    <div>
      <div class="eyebrow">Base dashboard</div>
      {#if renaming}
        <div class="rename">
          <input class="name-input" maxlength={NAME_RULES.maxLength.base} bind:value={nameDraft} onkeydown={onNameKey} use:focusSelect aria-label="Base name" />
          <button onclick={saveRename}>Save</button>
          <button onclick={() => (renaming = false)}>Cancel</button>
        </div>
        {#if nameError}<small class="not-enough">{nameError}{#if nameSuggestion}{' '}How about <button class="suggest" onclick={useSuggestion}>{nameSuggestion}</button>?{/if}</small>{/if}
      {:else}
        <h2>{base.name}{#if canRenameBase(s, base.id)}<button class="pencil" data-tip="rename" title="Rename this base" aria-label="Rename this base" onclick={startRename}>✎</button>{/if}</h2>
      {/if}
      <div class="sub">{region?.name}</div>
    </div>
    {#if s.bases.length > 1}
      <div class="travel">
        {#each s.bases as b}
          <button class:active={b.id === base.id} onclick={() => act((st) => travelTo(st, b.id))}>{b.name}</button>
        {/each}
      </div>
    {/if}
    {#if isRuleUnlocked(s, 'spareInputs')}
      <!-- Marius, 08.12: the simple controller is easy to switch on and off. -->
      <button class="auto" data-tip="auto" class:on={isRuleOn(s, 'spareInputs')}
        title="Spare the inputs (Process Control): a machine pauses for a minute when something it uses runs low and there is plenty of what it makes. For every base."
        onclick={() => act((st) => setAutomationRule(st, 'spareInputs', { on: !isRuleOn(st, 'spareInputs') }))}>
        Auto-pause: {isRuleOn(s, 'spareInputs') ? 'On' : 'Off'}
      </button>
    {/if}
    <button class="turn-on" title="Switch every building on this base on" onclick={onTurnOnAll}>Turn on all</button>
  </header>

  <div class="housing" title="Buildings stand around the dome. Only housing is limited, by how many colonists the dome can hold.">
    {#if capacity > 0}
      <span class="bar"><span style={`width:${Math.min(100, (plannedBeds(base) / capacity) * 100)}%`}></span></span>
      <span class="housing-text">{domeTier(base).name}: {bedsAt(s, base)}/{capacity} beds{plannedBeds(base) > bedsAt(s, base) ? ` (${plannedBeds(base) - bedsAt(s, base)} printing)` : ''}</span>
      {#if base.domeExpanding}
        <span class="status">Expanding… {Math.ceil(base.domeExpanding)} s</span>
      {:else if nextDomeTier(base) && domeTierMissingTechs(s, base).length > 0}
        {@const missingTechs = domeTierMissingTechs(s, base)}
        {#if missingTechs.length < (nextDomeTier(base)!.techs.length)}
          <small class="cost">Expanding to a {nextDomeTier(base)!.name} needs {missingTechs.map((t) => TECHS[t].name).join(' and ')} (research).</small>
        {/if}
      {:else if nextDomeTier(base)}
        {@const next = nextDomeTier(base)!}
        {@const missing = missingResources(s, next.cost)}
        <button data-tip="expand" class:short={missing.length > 0} onclick={(e) => onExpandDome(e)}>Expand to {next.name} ({next.capacity} beds)</button>
        <small class="cost">{costText(next.cost)}</small>
        {#if missing.length}<span class="not-enough">{notEnoughText(missing)}</span>{/if}
      {/if}
    {:else}
      <span class="housing-text">No Pressure Dome yet: nobody can live here but you.</span>
    {/if}
  </div>

  <!-- Deposits (Marius, 03.12): mines slow down as they run thin; the Rover finds small ones nearby. -->
  {#if kinds.length}
    <div class="deposits">
      {#each kinds as kind}
        {@const d = base.deposits[kind]!}
        {@const status = depositStatus(base, kind)}
        <span class="deposit" title={`${DEPOSITS[kind].name}: ${num(d.mined / 1000, 1)} of ${num(d.size / 1000, 1)} t mined. Mines here work at ${Math.round(depositFactor(base, kind) * 100)} %.`}>
          <span class="dname">{DEPOSITS[kind].name}</span>
          <span class="bar"><span class={status} style={`width:${Math.max(0, 100 - (d.mined / d.size) * 100)}%`}></span></span>
          <span class={`dstat ${status}`}>{num(depositLeft(base, kind) / 1000, 1)} t · {status === 'rich' ? 'rich' : `${Math.round(depositFactor(base, kind) * 100)} % speed`}</span>
        </span>
      {/each}
      {#if isTechDone(s, 'roverNavigation')}
        {@const found = surveyTarget(base, s)}
        {#if s.rover.surveyBaseId === base.id}
          <span class="status">Rover surveying nearby · {Math.ceil(s.rover.remaining)} s</span>
        {:else if isRoverBusy(s)}
          <small class="dim">Rover is out.</small>
        {:else if found}
          {@const missing = missingResources(s, DEPOSIT_RULES.survey.cost, base)}
          <button class:short={missing.length > 0} disabled={!canSurvey(s, base.id) && missing.length === 0} title={`Looks for a small ${DEPOSITS[found.kind].name} near this base (about ${Math.round(found.size / 1000)} t). Each survey here takes longer and finds less.`} onclick={(e) => (act((st) => launchSurvey(st, base.id)) ? sfx.build() : fail(e))}>Survey nearby</button>
          <small class="cost">{costText(DEPOSIT_RULES.survey.cost)} · {surveySeconds(base, s)} s</small>
          {#if missing.length}<span class="not-enough">{notEnoughText(missing)}</span>{/if}
        {/if}
      {/if}
    </div>
  {/if}

  <div class="meta">
    <span class:warn={base.brownoutEpisode}>Power {num(power?.generationKw ?? 0)} kW in / {num(power?.requestedKw ?? 0)} kW needed{base.brownoutEpisode ? ' · BROWNOUT, recharging battery' : ''}</span>
    {#if power?.batteryCapKj}<span>Battery {num(power.batteryKj)} / {num(power.batteryCapKj)} kJ</span>{/if}
    <span>Idle colonists: {idleColonists(s)}</span>
    {#if s.currentBaseId === base.id}<span class="cmd">★ Commander here (+1 worker everywhere)</span>{/if}
  </div>

  <div class="buildings" bind:this={cardsEl}>
    {#if selected}
      <button class="show-all" onclick={() => (selected = null)}>Show all buildings on {base.name}</button>
    {/if}
    {#each groups.filter((gr) => !selected || gr.type === selected) as group (group.type)}
      {#if group.list.length === 1}
        {@render card(group.list[0]!)}
      {:else}
      {@const gdef = BUILDINGS[group.type]}
      {@const n = group.list.length}
      {@const anyOn = group.list.some((b) => b.enabled)}
      {@const open = isOpen(group.type, n)}
      {@const broken = group.list.filter((b) => b.broken).length}
      {@const busy = group.list.filter((b) => b.status !== 'active').length}
      <div class="stack" class:open class:broken={broken > 0} class:flash={flashing(-1, gdef.category) || group.list.some((b) => flashing(b.uid, ''))}>
        <div class="stack-head">
          <button class="thumb" title="Open in the scene" onclick={() => select(group.type)}><BuildingArt art={BUILDING_ART[group.type]} category={gdef.category} state={stackArtState(group.list.map(artState))}
            progress={Math.min(...group.list.map(printProgress))} label={gdef.name} still /></button>
          <button class="name" aria-expanded={open} onclick={() => toggle(group.type, n)}>
            <span class="chev">{open ? '▾' : '▸'}</span><strong>{gdef.name}{n > 1 ? ` ×${n}` : ''}</strong>
          </button>
          <span class={`tag cat-${gdef.category}`}>{gdef.category}</span>
          <span class="total">{groupTotal(group.list)}</span>
          {#if broken}<span class="warn">⚠ {broken} broken</span>{/if}
          {#if busy}<span class="status">{busy} printing</span>{/if}
          {@render autoSwitch(group.type)}
          {#if gdef.powerKw < 0}
            <button class="all" class:on={anyOn} onclick={() => act((st) => setGroupEnabled(st, base.id, group.type, !anyOn))}>
              {anyOn ? 'All off' : 'All on'}
            </button>
          {/if}
          {#if gdef.upgradesTo && isBuildingUnlocked(s, gdef.upgradesTo) && group.list.some((b) => b.status === 'active')}
            {@const to = gdef.upgradesTo}
            {@const problem = upgradeProblem(group.type, to)}
            <button class="all" class:short={!!problem} title={`${costText(upgradeCost(group.type, to))} each.${problem ? ' ' + problem + '.' : ''}`}
              onclick={(e) => onUpgradeAll(group.type, to, e)}>Upgrade all → {BUILDINGS[to].name}</button>
          {/if}
        </div>
        {#if open}
          <div class="stack-cards">
            {#each group.list as b (b.uid)}{@render card(b)}{/each}
          </div>
        {/if}
      </div>
      {/if}
    {/each}

    {#if canQueue && base.queue?.length}
      <div class="queue" title="Print Scheduler: printed in this order as soon as the base can pay. Nothing is paid until a print starts.">
        <span class="eyebrow">Build queue {base.queue.length}/{BALANCE.buildQueue.maxTypes}</span>
        {#each base.queue as q, i (q.type)}
          {@const missing = missingResources(s, buildingCost(s, base, q.type), base)}
          <span class="qitem" class:head={i === 0}>
            <strong>{BUILDINGS[q.type].name}</strong> ×{q.count}
            {#if i === 0}<small>{buildBlocker(s, base, q.type) === 'housing' ? 'waiting for room in the dome' : missing.length ? 'waiting for ' + missing.map((r) => RESOURCES[r].name).join(', ') : 'next up'}</small>{/if}
            <button class="x" title="Take it off the queue" aria-label={`Remove ${BUILDINGS[q.type].name} from the queue`} onclick={() => act((st) => unqueueBuild(st, base.id, q.type))}>×</button>
          </span>
        {/each}
      </div>
    {/if}
    <button class="card add" data-tip="build" onclick={() => (showBuild = !showBuild)}>{showBuild ? 'Close build menu' : '+ Print a building'}</button>
  </div>

  {#if showBuild}
    <div class="buyrow">
      <span class="eyebrow">Buy</span>
      {#each AMOUNTS as a}
        <button class:active={$ui.buyAmount === a} onclick={() => ui.update((u) => ({ ...u, buyAmount: a }))}>
          {a === 'max' ? 'Max' : `×${a}`}
        </button>
      {/each}
      <span class="hint">{canQueue ? `The printer makes one at a time. Short of materials? Click to put it in the build queue (up to ${BALANCE.buildQueue.maxTypes} buildings).` : 'Prints are queued. The printer makes one at a time.'}</span>
    </div>
    <div class="buildmenu" bind:this={menuEl}>
      {#each menuGroups as gr (gr.name)}
        <div class="menu-group">
          <div class="eyebrow group-name">{gr.name}</div>
          <div class="menu-options">
            {#each gr.ids as id (id)}
              {@const def = BUILDINGS[id as BuildingId]}
              {@const plan = buyPlan(id)}
              {@const hints = makeHints(plan.missing, id)}
              <div class="opt" data-build={id} class:flash={focusType === id}>
                <button class="option" class:short={plan.n === 0} onclick={(e) => onBuild(id, e)}>
                  <span class="row"><strong>{def.name}{plan.n > 1 ? ` ×${plan.n}` : ''}</strong><span class={`tag cat-${def.category}`}>{def.category}</span></span>
                  <small>{def.description}</small>
                  <small class="cost">{costText(plan.cost)}{countOnBase(base, id) ? ` · ${countOnBase(base, id)} here` : ''}</small>
                  {#if plan.problem}<small class="not-enough">{plan.problem}{plan.n === 0 && queueable(id) ? ' · click to queue' : ''}</small>{/if}
                </button>
                {#if hints.length}
                  <div class="makes">
                    {#each hints as h (h.resource)}
                      {#if h.click}<span class="make by-hand" title={h.text}>{hintLabel(h)}</span>
                      {:else}<button class="make" title={h.text} onclick={() => goTo(makeTarget(h, base.id))}>{hintLabel(h)}</button>{/if}
                    {/each}
                  </div>
                {/if}
              </div>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  {/if}
</section>

<style>
  .dash { flex: 1 1 auto; min-height: 0; padding: 14px 16px; overflow-y: auto; }
  header { display: flex; align-items: flex-start; gap: 16px; }
  .pencil { margin-left: 8px; background: none; border: 1px solid transparent; color: var(--muted); font-size: 13px; padding: 0 4px; cursor: pointer; vertical-align: 2px; }
  .pencil:hover { color: var(--teal); border-color: var(--line); }
  .rename { display: flex; gap: 6px; align-items: center; }
  .suggest { background: none; border: none; padding: 0; color: var(--teal); text-decoration: underline; cursor: pointer; font: inherit; }
  .name-input { background: var(--card); color: var(--text); border: 1px solid var(--teal); border-radius: 4px; padding: 3px 6px; font-family: var(--font-display); font-size: 15px; letter-spacing: 0.04em; width: 14em; }
  h2 { margin: 0; font-family: var(--font-display); font-size: 18px; letter-spacing: 0.06em; }
  .sub { font-size: 12px; color: var(--muted); }
  .eyebrow { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--muted); }
  .travel { display: flex; gap: 4px; flex-wrap: wrap; }
  .travel .active { border-color: var(--teal); color: var(--teal); }
  .housing { display: flex; gap: 8px; align-items: center; margin: 12px 0 8px; }
  .housing .bar { width: 160px; height: 6px; border: 1px solid var(--line); border-radius: 3px; overflow: hidden; }
  .housing .bar span { display: block; height: 100%; background: var(--cat-housing, #b58cf0); }
  .housing-text { font-size: 11px; color: var(--muted); }
  .housing .cost { color: var(--gold); font-size: 11px; }
  .housing .status { color: var(--gold); font-size: 11px; }
  .meta { display: flex; gap: 14px; flex-wrap: wrap; font-size: 12px; color: var(--text-dim); margin-bottom: 10px; }
  .cmd { color: var(--gold); }
  .buildings { display: flex; flex-direction: column; gap: 6px; }
  .card { border: 1px solid var(--line); border-radius: 4px; padding: 8px 10px; background: var(--card); display: flex; flex-direction: column; gap: 4px; font-size: 12px; }
  .card.off { opacity: 0.55; }
  .queue { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 6px 8px; border: 1px dashed var(--line); border-radius: 4px; font-size: 12px; }
  .qitem { display: inline-flex; gap: 6px; align-items: center; padding: 2px 4px 2px 8px; border: 1px solid var(--line); border-radius: 3px; background: var(--card); }
  .qitem.head { border-color: var(--teal); }
  .qitem small { color: var(--muted); }
  .qitem .x { background: none; border: none; color: var(--muted); cursor: pointer; font-size: 13px; padding: 0 4px; }
  .qitem .x:hover { color: var(--red); }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  .card > .row { align-items: center; }
  .grow { flex: 1 1 auto; }
  /* Building art (step 2 of the visuals plan): a small live drawing; the big ones come with the base scene. */
  .thumb { flex: 0 0 auto; width: 56px; padding: 0; border: 1px solid transparent; border-radius: 3px; overflow: hidden; background: linear-gradient(#0b1320, #2e1813 83%, #4a1d0f 83%); }
  .thumb:hover { border-color: var(--teal); }
  /* Base scene and close-up (step 4): full width at the top of the detail view. */
  .scene-wrap { position: relative; margin: -14px -16px 12px; border-bottom: 1px solid var(--line); min-height: 26px; }
  .fold { position: absolute; right: 8px; top: 6px; z-index: 4; font-size: 10px; padding: 2px 7px; background: rgba(10, 16, 24, 0.8); color: var(--muted); letter-spacing: 0.06em; }
  .closeup { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); align-items: end; background: linear-gradient(#0b1320, #24140f); }
  /* The drawing's own ground line is at 100 of 120. */
  .closeup-art { background: linear-gradient(transparent 83.3%, #4f1f0d 83.3%); }
  .closeup-text { display: flex; flex-direction: column; gap: 4px; padding: 30px 16px 12px 8px; align-self: start; }
  .closeup-text h3 { margin: 0; font-family: var(--font-display); font-size: 16px; letter-spacing: 0.06em; }
  .closeup-text p { margin: 0; font-size: 12px; color: var(--text-dim); }
  .closeup-text .total { color: var(--teal); font-size: 12px; font-variant-numeric: tabular-nums; }
  .back { align-self: flex-start; color: var(--teal); margin-bottom: 4px; }
  .show-all { align-self: flex-start; color: var(--teal); font-size: 11px; }
  .tag { font-size: 9px; text-transform: uppercase; letter-spacing: 0.1em; padding: 1px 5px; border-radius: 2px; border: 1px solid currentColor; }
  .io { color: var(--text-dim); }
  .status { color: var(--gold); }
  .warn { color: var(--red); }
  .controls { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; margin-top: 2px; }
  .workers { display: inline-flex; gap: 4px; align-items: center; }
  .eff { color: var(--teal); font-variant-numeric: tabular-nums; }
  button { background: var(--btn); color: var(--text); border: 1px solid var(--line); border-radius: 3px; padding: 3px 8px; font: inherit; font-size: 12px; cursor: pointer; }
  button:hover:not(:disabled) { border-color: var(--teal); }
  button:disabled { opacity: 0.45; cursor: default; }
  button.short { opacity: 0.7; }
  button.short:hover { border-color: var(--red); }
  .not-enough { color: var(--red); font-size: 11px; }
  .card.broken { border-color: var(--red); }
  .card.flash { animation: flash 1s ease-in-out 4; }
  @keyframes flash { 50% { border-color: var(--gold); box-shadow: 0 0 14px rgba(242, 193, 78, 0.45); } }
  .repair { border-color: var(--red); color: var(--red); }
  .auto-one { font-size: 10.5px; padding: 1px 6px; color: var(--muted); }
  .auto-one.on { color: var(--teal); border-color: var(--teal); }
  .auto-one.master-off { opacity: 0.5; }
  .auto { margin-left: auto; align-self: center; color: var(--muted); }
  .auto + .turn-on { margin-left: 0; }
  .turn-on { margin-left: auto; align-self: center; border-color: var(--teal); color: var(--teal); background: rgba(62, 230, 214, 0.08); font-weight: 600; }
  .turn-on:hover { background: rgba(62, 230, 214, 0.16); }
  .stack { border: 1px solid var(--line); border-radius: 4px; padding: 4px 6px; background: var(--card); }
  .stack.open { background: rgba(14, 22, 33, 0.5); }
  .stack.broken { border-color: var(--red); }
  .stack.flash { animation: flash 1s ease-in-out 4; }
  .stack-head { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; padding: 2px 0; font-size: 12px; }
  .stack.open .stack-head { padding-bottom: 6px; }
  .stack-head .name { display: inline-flex; gap: 6px; align-items: baseline; border: 0; background: none; padding: 2px 0; }
  .stack-head .name:hover strong { color: var(--teal); }
  .chev { color: var(--muted); width: 8px; }
  .stack-head .total { color: var(--teal); font-variant-numeric: tabular-nums; font-size: 11px; }
  .stack-head .all { margin-left: auto; }
  .stack-head .auto-one { margin-left: auto; }
  .stack-head .auto-one + .all { margin-left: 0; }
  .stack-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 6px; }
  button.on { border-color: var(--teal); color: var(--teal); }
  .controls .cost { color: var(--gold); font-size: 11px; }
  .buyrow { display: flex; gap: 4px; align-items: center; flex-wrap: wrap; margin-top: 10px; }
  .buyrow .eyebrow { margin-right: 4px; }
  .buyrow .active { border-color: var(--teal); color: var(--teal); }
  .buyrow .hint { margin-left: 8px; font-size: 11px; color: var(--muted); }
  .add { align-self: stretch; border-style: dashed; color: var(--teal); align-items: center; justify-content: center; min-height: 60px; font-size: 13px; }
  .buildmenu { display: flex; flex-direction: column; gap: 10px; margin-top: 10px; }
  .group-name { margin-bottom: 4px; }
  .menu-options { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 6px; }
  .opt { display: flex; flex-direction: column; border-radius: 3px; }
  .opt.flash { animation: flash 1s ease-in-out 4; }
  .option { display: flex; flex-direction: column; gap: 2px; text-align: left; padding: 8px 10px; flex: 1 1 auto; }
  .makes { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px 2px 0; }
  .by-hand { color: var(--muted); border: 1px dashed var(--line); border-radius: 3px; }
  .make { font-size: 10.5px; padding: 1px 6px; color: var(--teal); border-color: var(--teal-dim, var(--line)); }
  .option small { color: var(--muted); font-size: 11px; }
  .option .cost { color: var(--gold); }
  .deposits { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; padding: 4px 0 6px; font-size: 11.5px; }
  .deposit { display: inline-flex; align-items: center; gap: 6px; }
  .deposit .dname { color: var(--text-dim); }
  .deposit .bar { width: 60px; height: 5px; background: var(--line); border-radius: 3px; overflow: hidden; display: inline-block; }
  .deposit .bar span { display: block; height: 100%; background: var(--cat-mine); }
  .deposit .bar span.thinning { background: var(--gold); }
  .deposit .bar span.worn { background: var(--red); }
  .dstat { font-family: var(--font-mono); font-size: 10.5px; color: var(--muted); }
  .dstat.thinning { color: var(--gold); }
  .dstat.worn { color: var(--red); }
  .deposits button { font-size: 11px; padding: 2px 8px; }
  .deposits .dim { color: var(--muted); }
  /* Category colours for tags. */
  .cat-empty { opacity: 0.4; }
  .cat-core { background: #9aa4b1; color: #9aa4b1; }
  .cat-power { background: #f2c14e; color: #f2c14e; }
  .cat-battery { background: #e6a23c; color: #e6a23c; }
  .cat-mine { background: #c1440e; color: #e0703c; }
  .cat-water { background: #3b9ede; color: #5bb6f0; }
  .cat-oxygen { background: #3ee6d6; color: #3ee6d6; }
  .cat-food { background: #6cc56c; color: #6cc56c; }
  .cat-housing { background: #b58cf0; color: #b58cf0; }
  .cat-decoration { background: #e59cff; color: #e59cff; }
  .cat-landing { background: #ffb07a; color: #ffb07a; }
  .cat-research { background: #5a7cff; color: #8aa0ff; }
  .cat-storage { background: #8d8d8d; color: #b5b5b5; }
  .cat-factory { background: #d06b9b; color: #e88ab6; }
  .cat-project { background: #ffffff; color: #ffffff; }
  .cat-terraform { background: #7bd88f; color: #7bd88f; }
  .tag.cat-core, .tag.cat-power, .tag.cat-battery, .tag.cat-mine, .tag.cat-water, .tag.cat-oxygen, .tag.cat-food,
  .tag.cat-housing, .tag.cat-decoration, .tag.cat-landing, .tag.cat-research, .tag.cat-storage, .tag.cat-factory, .tag.cat-project, .tag.cat-terraform { background: transparent; }
</style>
