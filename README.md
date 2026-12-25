# Kelly's Cold Swim Log

Sea temperatures for East Anglian beaches, with an optional swim diary kept in the visitor's own browser.
About every half hour a GitHub job reads the buoys and updates the page. Each logged swim uses the reading closest to its time.

Page: https://stuartdrew.github.io/swim-temps/

**Settings > Pages > Source** must be set to **GitHub Actions**. To update straight away, open **Actions > Update sea temperatures > Run workflow**.

## If something goes wrong

- **The run is red at "deploy":** the Pages source is not set to GitHub Actions. Set it, then run the workflow again.
- **The run is red at "Flag a failed collection":** no WaveNet readings came through. Open the "npm run fetch" step to see why. The page keeps the last readings, with their times.
- **It can't save the readings:** in **Settings > Actions > General**, set Workflow permissions to **Read and write**.

GitHub can start scheduled jobs late when it is busy. The next run fills in any readings that were missed for the other buoys. Felixstowe and Sizewell only offer their newest reading, so they can have gaps.

Data: Cefas WaveNet and the National Network of Regional Coastal Monitoring Programmes. Readings are not quality-controlled.

Tides come from `site/tides.json`, which runs to the end of 2031. It is made by `scripts/make-tides.mjs` from TICON-4 tidal constants (CC BY 4.0) for Cromer and Lowestoft. The page adds a fixed number of minutes for each beach.
