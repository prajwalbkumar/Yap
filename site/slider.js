// Show the same value that screen readers announce, only during direct use.
export function sliderFeedback(slider) {
  const bar = slider.parentElement
  let timeout
  function show() {
    bar.dataset.level = slider.getAttribute("aria-valuetext")
    bar.classList.add("show-level")
    clearTimeout(timeout)
    timeout = setTimeout(() => bar.classList.remove("show-level"), 900)
  }
  for (const type of ["input", "change", "click", "pointerdown", "focusin"]) {
    bar.addEventListener(type, show)
  }
  for (const type of ["keydown", "wheel"]) {
    bar.addEventListener(type, (event) => {
      if (event.defaultPrevented) show()
    })
  }
}
