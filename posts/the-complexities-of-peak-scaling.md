---
title: "The Complexities of Peak Scaling"
description: "Scaling software services for peak traffic contains a surprising amount of detail."
date: "2026-12-13"
tags: ["Software Engineering"]
---

Simple things get complex quickly. This is highlighted well in ["Reality has a surprising amount of Detail"](https://johnsalvatier.org/blog/2017/reality-has-a-surprising-amount-of-detail), a blog post I often see on [HackerNews](https://news.ycombinator.com/) appreciating the complexities in things that seem simple from afar.

Playing with, and understanding these problems, is something that keeps my job as a software engineer enjoyable. I have recently found a topic that I think is "deceptively complex" that I'd like to explain.

Let's imagine for a second that you work at a large international shopping company. Your team owns some service that does something. Your boss comes to you and says: "Ensure our services are appropriately scaled for peak traffic". At first glance, this simple request feels like it has a simple answer. After all, you instantly understand the problem: We're going to see a large amount of traffic in a short amount of time, and we need to ensure we can serve it! This deceivingly simple question has a harder answer than you'd think.

## What type of application do you have?

Maybe your team's application is a fleet of webservers. Maybe it's an event processing system, a database, or a data analysis pipeline. Each of these applications may or may not require scaling and will be impacted by peak traffic in different ways. In this post, I mainly want to discuss the complexities of peak traffic though, so let's assume from now on that your team owns a 'simple' webserver - an application that serves a webpage to customers.

This allows us to assume that incoming traffic is roughly proportional to people viewing your site at any one time. There are still many hidden intricacies about _how_ this webserver could be hosted, which change how you'll have to scale it. For example: Is the fleet a fixed size and you need to manually re-size it? Does it _autoscale_ or is it _serverless_ and scaling "should just work"? How is this scaling performed? Again, there are a lot of options here and I'm going to hastily shelve them all because that's not what this post is about.

Being an enterprising young developer, you split your task into two questions:

* When and how much traffic do we expect to see?
* How much traffic can one machine serve?

Because you figure that after answering both of these, scaling is a fairly simple multiplication question. For example, if one machine serves 1 request per second, and we expect 10 requests per second, then we need 10 machines! (Plus some more as a safety factor and some more for multi-availability-zone redundancy).

## When is peak?

So let's start somewhere incredibly simple. "When is peak?". You'll need to scale before this date, so it's important for deadlines. You'll also want to be aware of it when it's happening, because you probably don't want to deploy any risky new code on those days. Surely we can answer this?

### What holiday is it?

Let's say that hypothetically the holiday in question is the capitalistic concoction "Black Friday". According to the internet [Black Friday](https://en.wikipedia.org/wiki/Black_Friday_(shopping)) is the "Friday after Thanksgiving in the United States", and Thanksgiving is every fourth Thursday in November, which in 2026 is November 26th. So peak is November 27th, right? Well, maybe! Peak is whenever customers show up at your website, and this behaviour will be different depending on the holiday. Let's compare Black Friday and Christmas. Black Friday is a shopping-oriented "holiday" largely driven by marketing and deals, so intuitively you'd assume customers will arrive when your Black Friday deals start. Christmas on the other hand is (at least in the western world) more of a family oriented traditional holiday, where lots of shopping is done before the holiday, but Christmas itself is relatively slow. So to determine when peak is, you'll probably want to talk to your marketing department and determine what their plans are for Black Friday. After all, it's probably important to know if this year's major marketing strategy is a massive deal for one specific day, or a month-long marathon.

### When and how is marketing celebrating this holiday

The marketing department comes back to you and says "Our estimate is that Black Friday sales will drive a maximum of 1.5x normal traffic between November 19 and November 30". Something important to take away from this statement is that it's an _estimate_. Not only can it be easily revised up or down, but marketing can't read the future, they don't know if a TikTok might go viral, and drive 2x traffic for no reason[^1], or maybe consumer sentiment is down this year and you won't even get close to predictions.

Before you scale up your service by 1.5x between these dates and call it a day, you remember: "Wait, that guidance was from the US marketing department! What about other countries?" Very good point! Let's look at the dates that Amazon celebrated Black Friday this year:

* USA: Nov 19 -> Nov 30
* Japan: Nov 30 -> 7 Dec
* Australia: Nov 17 -> Nov 30
* India: Nov 27 -> Nov 30
* Turkey: Oct 30 -> Nov 27

😳. That's tricky. Oh, and remember that these dates are specified in those countries' local timezone which may or may not be the same date in your home timezone. Additional fun fact, in Turkey it's not called "Black Friday" because Friday is sacred in Islam, so it's actually "Gülümseten Kasım" which means "Smiling November".

So each country has its own peak dates. They have their own marketing teams with their own strategies and their own predicted traffic. Depending on the hosting intricacies of your service, that probably affects how you're going to scale it. If you have a fleet for each country you operate in, you can expect to scale them independently. If you have a single fleet, then scaling is probably simpler, but you'll have the combine the traffic estimates from each marketplace to form a global estimate.[^2]

### What about other more specific holidays at the same time?

Naturally this large shopping website sells a lot of different things: knicknacks, cars, videogames, food... everything under the sun! And some of these items have category-specific pages with category-specific functionality. For example, maybe car purchases may link to pages for financing deals, and grocery pages need widgets for various government programs to pay for food. If you own one of these pages, maybe you have to worry about entirely different peaks. For example, grocery pages probably don't need to care about Black Friday, but most certainly should prepare for Thanksgiving, or Diwali in India which was a whole month earlier! Maybe if you're in the digital purchases team, you should be more concerned about the GTA6[^3] release than Christmas!

### Where in the order flow do your pages sit?

But wait, there's more! The shopping experience can be broadly broken into a three parts. Pre-purchase, checkout, and post-purchase. If the page your team owns is pre-purchase, peak is probably when marketing expects peak to be. If your team owns pages in the post-purchase flow, like product feedback pages, or returns pages, then peak traffic may be smeared out over the following weeks, and not aligned with predicted traffic at all!

### Looking back at previous years 

All these solutions so far rely on predictions. Another method of determining when peak will be, is to simply look at last year's traffic and see when it increases, and by how much. For long-running services with good monitoring, this can be all you need! However if:

* The service has significantly changed from last year
* Your service added/removed clients since last year
* Customer behaviour has meaningfully changed
* The marketing strategy is completely different
* Your metrics have disappeared because you don't store them for over a year to save money

then traffic may not exactly reflect last year.

## How much traffic can the fleet handle

Alright, now that we've established that a rough guesstimate of peak load and timing is the best we're going to get, let's move onto figuring out how much load our servers can handle.

### Your Fleet's Peak Load

This is unfortunately another rather tough question, because unless:

* Your software is at a maturity level where you're running stress tests every new code version,
* or you recently suffered a large cascading failure (I'm so sorry)

then you're probably not really sure about the maximum rate of requests your server can handle. I also won't be expanding specifically on stress testing, because the field of stress testing is complex[^4] and I'm not the most qualified to explain it. Without proper stress tests, you'll always be operating on a wing and a prayer, but there are still some janky estimates you can perform if you don't have them:

* You can again look back on the size of your fleet for last year's peak and the traffic you served, and assume that your fleet can still safely serve that rate. This risks you constantly overscaling your fleet, but you should be safe at least.
* It's possible that when you re-deploy your service, it takes some servers out of action temporarily, increasing the load on the remaining servers. If you safely handled this rate, then you have a better estimate about your limit.
* You could slowly turn off servers from your fleet until you see a latency impact, and then you could increase it again (🥵 spicy option 🥵).

### Throttling

How else can your service fail even if it's not hitting peak load? Well, maybe you heard that throttling prevents cascading failures at some point in the past, and you've implemented a hardcoded cap on the number of total requests your service can serve. If so, you'd better make sure that this limit is _also_ above the expected peak traffic.

Not only this, but your service has dependency services right? The services you rely on? Well, do any of **them** have throttling limits that you're going to exceed during peak traffic, when you start calling them more?

## Conclusion

Scaling a webserver for peak traffic is a lot more complex than you'd think it would be, and more often than not, relies almost entirely on a patchwork of educated guesses.

The primary job of the engineer for peak scaling isn't to guarantee that your services won't go down, but to trade off between risk and cost.[^5] The risk is that if your page goes down, you're going to lose a lot of money, but to mitigate that risk you'll need to spin up servers in more regions, and spend engineer time understanding your system. This also costs money in real dollars, and the opportunity cost of not working on new features.[^6]

![A plot showing the optimisation problem engineers try to solve. If you don't prepare, the expected loss due to outage is large, but if you prepare too much, you spend too much time and money preparing!](/images/blog/the-complexities-of-peak-scaling/total_risk_of_peak.png)

Doing a good job of peak scaling is to reasonably understand the peaks you will experience, and reasonably prepare for them, given the approximate importance of your page. Yes this is incredibly fuzzy and ill-defined. Yes, that's the best you're going to get.

![A meme showing two astronauts standing on the Moon, looking at Earth. The larger astronaut points a gun at the smaller astronaut. Text at the top reads, "Always have been." The smaller astronaut asks, "Wait, we're just making educated guesses?"](/images/blog/the-complexities-of-peak-scaling/meme.png)

And if there is an outage, the circumstances should be extenuating enough that management would deem it not worth preparing for. 😉 Things like:
* [Sorry, we didn't anticipate a missile taking down multiple datacentres in the middle east](https://www.tomshardware.com/tech-industry/iranian-missile-blitz-takes-down-aws-data-centers-in-bahrain-and-dubai-amazon-declares-hard-down-status-for-multiple-zones).
* [Sorry, we didn't anticipate a cyber attack taking down our latest competitor](https://www.news24.com.au/news/australia/coles-website-crashing-due-to-high-demand-as-woolworths-and-australia-post-remain-offline-over-separate-cyber-attacks/news-story/45fdb525af48b60eb0eb53ef03cf4141).

---

## Footnotes

[^1]: Or maybe a more realistic scenario in 2026 Australia is that a cyber attack takes out your largest competitor.
[^2]: Also RIP latency for all countries not located near your mega-fleet.
[^3]: An excellent way to date this blog post in the future.
[^4]: If you want to just skim a paper summarizing the state of stress testing circa 2015, give this a read: https://doi.org/10.1109/TSE.2015.2445340
[^5]: I initially had 'time' in this tradeoff too, but if you consider that engineering time costs money, and you could theoretically throw more engineers at this problem to get it done quicker, then really you're just trading off between risk and cost.
[^6]: Naturally, it follows that as the website becomes more profitable, the imposed bureaucratic process and costs associated with minimising risk should also increase.