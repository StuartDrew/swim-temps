# Cold swim log

Sea temperatures for East Anglian beaches, with an optional swim diary kept in the visitor's own browser.
About once an hour a GitHub job reads the buoys and updates the page.

Page: https://stuartdrew.github.io/swim-temps/

**Settings > Pages > Source** must be set to **GitHub Actions**. To update straight away, open **Actions > Update sea temperatures > Run workflow**.

## If something goes wrong

- **The run is red at "deploy":** the Pages source is not set to GitHub Actions. Set it, then run the workflow again.
- **The run is red at "Flag a failed collection":** no WaveNet readings came through. Open the "npm run fetch" step to see why. The page keeps the last readings, with their times.
- **It can't save the readings:** in **Settings > Actions > General**, set Workflow permissions to **Read and write**.

GitHub can start hourly jobs late when it is busy, so readings can be older than an hour. Each one shows its time.

Data: Cefas WaveNet and the National Network of Regional Coastal Monitoring Programmes. Readings are not quality-controlled.
