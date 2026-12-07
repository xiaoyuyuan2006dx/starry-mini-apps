"use strict";

const StarGalley = (() => {
  function element(tag, cls, words) {
    const item = document.createElement(tag);
    if (cls) item.className = cls;
    if (words) item.textContent = words;
    return item;
  }

  function entry(content, id, label, action, portrait=false) {
    const button = element("button", "galley-entry");
    button.id = id;
    button.type = "button";
    const icon = element(portrait ? "img" : "i", portrait ? "family-thumb" : "spoon-icon");
    if (portrait) { icon.src="./art/soymilk.webp"; icon.alt=""; }
    icon.setAttribute("aria-hidden", "true");
    button.append(icon, element("span", "", label), element("i", "entry-arrow"));
    button.addEventListener("click", action);
    content.append(button);
  }

  function album(content, record, action) {
    if (record.seen & 1) {
      const label = record.bonus ? "奶氏家族 08 · 豆奶的小摊" : "奶蛙家的小灶 · 谁在敲锅？";
      entry(content, "galley-album", label, action,record.bonus);
    }
  }

  function invite(content, action) {
    entry(content, "galley-invite", "去奶蛙家的小灶，听听是谁在敲锅", action);
  }

  function letter(fresh, hooks, newHull) {
    const panel = element("article", "galley-letter" + (fresh ? " freshly-opened" : ""));
    panel.tabIndex = -1;
    const art = element("img", "galley-art");
    art.src = "./art/soymilk.webp";
    art.alt = "奶氏家族图鉴 08 的豆奶，留着深色头发，双手抱着银锅。";
    art.width = 512; art.height = 512;
    const title = element("h3", "letter-title", "豆奶出摊");
    panel.setAttribute("aria-label", "已收藏豆奶番外明信片");
    const portrait=element("div","family-ticket");
    const copy=element("div","family-copy");
    copy.append(element("small","family-issue","奶氏家族 / 图鉴 08"),title,
      element("p","galley-quote","豆奶抱锅坐上副驾。船尾的奶豆眨眨眼：“我这边是敞篷。”"));
    portrait.append(art,copy); panel.append(portrait);
    const reward=element("div","soy-reward");
    const label=element("strong","soy-label",fresh ? "三响开摊 · 双件入坞" : "摊车与豆奶尾焰");
    const hint=element("p","soy-hint",newHull && newHull.includes("小灶奶锅") ? "小灶奶锅也到港了。装上尾焰，奶豆一蹦，锅盖就跳。" : "豆奶坐副驾，06 号奶豆在船尾跟飞。摊车和尾焰都可以单独装备。");
    hint.setAttribute("aria-live","polite");
    const tools=element("div","soy-tools"), board=element("button","soy-board"), equip=element("button","soy-equip");
    const dock=element("button","soy-dock","到船坞试装 ›");
    board.type=equip.type=dock.type="button"; board.id="soy-board"; equip.id="soy-equip"; dock.id="soy-dock";
    function status() {
      const selected=hooks.selected(), boarded=hooks.onBoard();
      board.setAttribute("aria-pressed",String(boarded)); board.disabled=boarded;
      board.textContent=boarded ? "豆奶已登船 ✓" : "请豆奶登船";
      equip.setAttribute("aria-pressed",String(selected)); equip.textContent=selected ? "卸下豆奶尾焰" : "装备豆奶尾焰";
    }
    board.addEventListener("click",()=>{
      if (!hooks.board()) return;
      status(); hint.textContent="豆奶坐稳了。回到航线就能带着摊车出发。";
    });
    equip.addEventListener("click",()=>{
      if (!hooks.equip()) return;
      status();
      hint.textContent=hooks.selected() ? "奶豆跟飞就位。正中环心时，看第二只翻跟头。" : "已换回琥珀原色。奶豆在船坞等你。";
    });
    dock.addEventListener("click",hooks.dock);
    status(); tools.append(board,equip); reward.append(label,hint,tools);
    const foot=element("div","family-footer");
    foot.append(element("small","art-credit","奶蛙官网原图 · 06 奶豆 / 08 豆奶"),dock);
    panel.append(reward,foot);
    return panel;
  }

  function render(content, unlocked, hooks) {
    if (unlocked) { content.append(letter(false,hooks)); return; }
    const scene = element("div", "galley-mix");
    const pot = element("button", "galley-pot");
    pot.id = "galley-pot"; pot.type = "button";
    const illustration = element("span", "pot-art");
    illustration.setAttribute("aria-hidden", "true");
    illustration.append(element("i","pot-star a"), element("i","pot-star b"),
      element("i","pot-star c"), element("i","pot-steam"), element("i","pot-bowl"));
    const counter = element("span", "pot-count", "0 / 3");
    pot.append(illustration, element("strong", "", "敲敲锅边"), counter);
    const caption = element("p", "pot-story", "奶蛙把你领到后厨。锅边夹着张便签：“敲三下，我就出摊。”");
    caption.setAttribute("aria-live", "polite");
    const keeper=element("div","pot-keeper"), frog=element("img");
    frog.src="./art/naiwa.webp"; frog.alt="奶蛙"; frog.width=46; frog.height=46;
    keeper.append(frog,caption); scene.append(pot,keeper);
    content.append(scene);
    let hits = 0;
    pot.addEventListener("click", () => {
      if (hits >= 3) return;
      hits++;
      pot.dataset.beat = String(hits);
      counter.textContent = hits + " / 3";
      hooks.sound(hits);
      if (hits < 3) {
        caption.textContent = hits === 1 ? "叮。锅后面露出一撮头发。奶蛙赶紧让开副驾驶。" : "咚。一双黄手把锅抱紧了。锅里有个小家伙眨了眨眼。";
        return;
      }
      const newHull=hooks.unlock();
      const card = letter(true,hooks,newHull);
      scene.replaceWith(card);
      content.scrollTop = 0;
      try { card.focus({preventScroll:true}); } catch (_) { card.focus(); }
    });
  }

  return {album, invite, render};
})();
