// Before-and-after slider: moves the divider when the range input changes
document.querySelectorAll('[data-compare]').forEach(function (box) { // find every slider box on the page
  var range = box.querySelector('.compare-range'); // the invisible range input stretched over the box
  function update() { // runs every time the slider moves
    box.style.setProperty('--pos', range.value + '%'); // hands the position to the CSS, which crops the "before" layer
  } // end of update
  range.addEventListener('input', update); // update while dragging, tapping or using arrow keys
  update(); // set the starting position once on load
}); // end of the loop over slider boxes
