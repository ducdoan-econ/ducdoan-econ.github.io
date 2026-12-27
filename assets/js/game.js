// Pixel scene on top of the quote window. The graduate jumps two stacks of books and
// crashes into the third, unless the visitor drops two piles of books as steps for him.
// Drawings: _includes/runner.html. Styles: .game in style.scss.
(function () {
  var game = document.querySelector(".game");
  if (!game || !game.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var runner = game.querySelector(".runner");
  var body = runner.querySelector("svg");
  var tower = game.querySelector(".tower");
  var steps = Array.from(game.querySelectorAll(".pile"));
  var bubble = game.querySelector(".bubble");
  var button = game.querySelector("button");
  var click = matchMedia("(hover: none)").matches ? "Tap" : "Click";

  var STEP = 12; // height of one step; the tower is three steps high
  var UP = "cubic-bezier(0.33, 1, 0.68, 1)";
  var DOWN = "cubic-bezier(0.32, 0, 0.67, 0)";
  var x = 0, y = 0;
  var placed = 0;     // piles the visitor has added in this round
  var locked = false; // he is close to the steps: new piles wait in the air

  function wait(ms) { return new Promise(function (done) { setTimeout(done, ms); }); }
  function pose(name) { runner.dataset.pose = name; }
  function say(text) { bubble.textContent = text; bubble.hidden = !text; }
  function place(newX, newY) {
    x = newX; y = newY;
    runner.style.translate = x + "px 0";
    body.style.translate = "0 " + y + "px";
  }
  function slide(toX, ms) {
    return runner.animate({ translate: [x + "px 0", toX + "px 0"] }, { duration: ms, fill: "forwards" });
  }
  function settle(animations, toX, toY) {
    return Promise.all(animations.map(function (a) { return a.finished; })).then(function () {
      place(toX, toY);
      animations.forEach(function (a) { a.cancel(); });
    });
  }
  function run(toX, speed) {
    pose("run");
    return settle([slide(toX, (toX - x) / speed)], toX, y);
  }
  function jump(toX, toY, peak, ms) {
    pose("air");
    var arc = body.animate([
      { translate: "0 " + y + "px", easing: UP },
      { translate: "0 " + peak + "px", easing: DOWN },
      { translate: "0 " + toY + "px" }
    ], { duration: ms, fill: "forwards" });
    return settle([slide(toX, ms), arc], toX, toY);
  }

  function drop(pile) {
    pile.classList.remove("waiting");
    pile.animate([
      { translate: "0 -72px", easing: DOWN },
      { translate: "0 0", offset: 0.6, easing: UP },
      { translate: "0 -6px", offset: 0.8, easing: DOWN },
      { translate: "0 0" }
    ], 450);
  }
  function label() {
    button.setAttribute("aria-label", "Drop books to help the graduate climb (" + placed + " of " + steps.length + ")");
  }
  button.addEventListener("click", function () {
    if (placed === steps.length) return;
    var pile = steps[placed++];
    pile.removeAttribute("hidden"); // SVG elements have no .hidden property
    if (locked) pile.classList.add("waiting"); else drop(pile);
    if (!bubble.hidden) say(placed < steps.length ? "One more!" : "Thanks!");
    label();
  });

  async function crash() {
    pose("dead");
    tower.animate({ rotate: ["0deg", "6deg", "-2deg", "1deg", "0deg"] }, 600);
    await wait(560);
    var fall = body.animate([
      { translate: "0 " + y + "px", opacity: 1, easing: UP },
      { translate: "0 " + (y - 21) + "px", opacity: 1, offset: 0.28, easing: DOWN },
      { translate: "0 120px", opacity: 1, offset: 0.83 },
      { translate: "0 165px", opacity: 0 }
    ], { duration: 1260, fill: "forwards" });
    await fall.finished;
    body.style.opacity = 0;
    fall.cancel();
  }
  async function win() {
    pose("win");
    say("I know something!");
    bubble.classList.add("beside");
    await body.animate([
      { translate: "0 " + y + "px", easing: UP },
      { translate: "0 " + (y - 6) + "px", easing: DOWN },
      { translate: "0 " + y + "px" }
    ], { duration: 400, iterations: 8 }).finished;
    say("");
    bubble.classList.remove("beside");
    await Promise.all([body].concat(steps).map(function (el) {
      return el.animate({ opacity: [1, 0] }, 400).finished;
    }));
    body.style.opacity = 0;
    steps.forEach(function (pile) { pile.setAttribute("hidden", ""); });
    placed = 0;
    label();
  }

  async function round() {
    var width = game.clientWidth;
    var speed = width * 0.71 / 3000;
    var wall = width * 0.84; // left edge of the tower
    place(0, 0);
    body.style.opacity = 1;
    await run(width * 0.1, speed);
    await jump(width * 0.34, 0, -30, 1000);
    await run(width * 0.38, speed);

    locked = true;
    say("");
    var helped = placed;
    if (helped === 0) {
      await jump(width * 0.62, 0, -30, 1000);
      await run(width * 0.645, speed);
      await jump(wall - 43, -12, -14, 270);
      await crash();
    } else {
      await jump(wall - 61, -STEP, -36, 1150); // onto the first pile
      if (helped === 1) {
        await jump(wall - 36, -STEP * 2 + 4, -STEP * 2, 270);
        await crash();
      } else {
        await jump(wall - 34, -STEP * 2, -STEP * 2 - 8, 420);
        await jump(wall - 7, -STEP * 3, -STEP * 3 - 8, 420);
        await win();
      }
    }
    locked = false;
    steps.forEach(function (pile) { if (pile.classList.contains("waiting")) drop(pile); });
    if (helped < steps.length) {
      say(["Help! " + click + " to add books", "One more!", "Thanks!"][placed]);
      await wait(1600);
    } else {
      await wait(900);
    }
  }

  label();
  button.hidden = false;
  (async function () {
    // Stops for good once the quote window is closed.
    while (!document.getElementById("quote").hidden) await round();
  })();
})();
