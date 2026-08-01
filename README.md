# North Beach Repair Estimator Prototype

This is a standalone browser-based prototype for testing the pricing framework.

## Open it

1. Extract the ZIP file.
2. Open `index.html` in a browser.
3. Change the job inputs and business assumptions.
4. Review the internal calculation and Jobber-ready output.

No installation, server, API key, or internet connection is required.

## Current supported service

- Installation of new drywall
- Wall or ceiling
- Hang only, Level 3, or Level 4 finishing
- Optional existing drywall removal
- Optional primer
- Adjustable number of visits
- Difficulty multipliers

## Prototype calculation

The estimate uses:

- Minimum service charge, including a configurable amount of labor
- Additional labor at a configurable selling rate
- Fixed setup, administration, and travel time
- Production time per sheet equivalent
- Surface and difficulty multipliers
- Material cost and markup
- Consumables
- Contingency
- Quote rounding

## Important design choice

The estimator does not simply multiply a complete job price by the number of sheets.

It separates:

- Fixed job time
- Per-sheet production time
- Per-sheet materials
- Multi-visit travel time
- Risk and complexity

This prevents setup, administration, and travel from being multiplied incorrectly.

## Next development steps

1. Test labor assumptions against realistic drywall examples.
2. Decide whether the minimum service charge should remain part of all larger-job formulas or operate only as a price floor.
3. Break drywall work into more precise production units:
   - hanging
   - taping
   - coating
   - sanding
   - priming
   - demolition
4. Add wall dimensions and automatic sheet/waste calculations.
5. Save estimate history.
6. Add additional service recipes.
7. Add AI job-description parsing.
8. Add Jobber integration after the quote format is stable.

## Files

- `index.html` — interface
- `styles.css` — visual design
- `app.js` — pricing logic and output generation
