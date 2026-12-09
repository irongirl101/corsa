
# corsa
A community based F1 prediction space :)  

Tech Stack -> React frontend + Django backend + PostgreSQL db + Analysis py engine + F1 data sources (f1-replay / OpenF1[https://openf1.org/])

### Ideas so far 
- uses f1-replay : good resource for data
- or multiviwer
- people can make a yearly prediction and weekly predictions (hidden/not need to see)
- higher the stake, more points gained : make leaderboard style
- highest point scorer at the end of the year - gets bragging rights + their name etched on a digital trophy of sorts - wcc trophy type 
- make a blog for the newbies that wanna participate
- make a discord channel/group for this
- from all the data from replay and other stuff, we could 1. build a predictor, 2. use that data to combine multiple pieces of data to understand what the driver is doing on track, and how is it different to his teammate, etc
- allow people to make personalized profiles :p
- each person should be able to make 3 predictions tops (2 race related, 1 out of pocket)
- Prediction topics could be
  - Position
  - crashes
  - dotd
  - DNFs/DNSs etc
  - technical stuff
  - Lifestyle stuff
  - random drops relative
- Could have spaces for each track - some details, technical details, who won last time, fastest lap
- A persons profile should contain all their previous predictions for the season and leaderboards they are part of 
- we’ll have a 
1. predictions page to choose the predictions for that weekend
2. ⁠a leaderboard page with a search bar
3. ⁠a blog page
4. ⁠profile page with options to edit and customise everything


### Prediction Pipeline:

Two predictions can be done over the season:
1. Year end predictions for WDC and WCC (for now)
2. Weekly Predictions for quali positions and race positions (for now)

This is done by 
- for weekly predictions [predict before fp1 ends]: historical data will be taken for each driver on the current grid in that track.
- It also takes in quali positions + any penalties which occur over the weekend
- Analysis engine takes these attr into the engine (works with a formula + weights for each attr appropriately) which gives out a number
- This number falls into a range which gives points based on a dynamic reward system based on track data (which will be set before the weekend starts)
- for yearly preditctions [after the pre-season testing]: Same process but having more broad analysis of data over the years and has a bigger reward. It will be hidden from the user after the time and will be revealed in the end

Future enhancement: 
- most importantly, more attributes or better combining of them to have more accurate analysis
- forums 
- the leaderboard page should include being able to join leaderboards
- Redis caching
