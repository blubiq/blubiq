




import { __ } from '../i18n';
import type { View } from './context';

export interface Guide {
	 
	title: string;
	 
	intro: string;
	 
	read: string[];
	 
	dontRead: string[];
	 
	useFor: string[];
	 
	notFor: string[];
	 
	example: string;
}

 
export function guideFor( view: View | 'cleanup' ): Guide | null {
	const guides: Record< string, Guide > = {
		overview: {
			title: __( 'How to read the Overview', 'blubiq' ),
			intro: __(
				'The summary of the chosen period: how many people visited the site, what they looked at, where they come from and what actions they took.',
				'blubiq'
			),
			read: [
				__(
					'At the top are the totals: “Visitors” are the people, “Visits” the times they came in, “Views” the pages opened.',
					'blubiq'
				),
				__(
					'The chart shows the trend day by day: look at the shape, not the single point.',
					'blubiq'
				),
				__(
					'The cards below (“Pages”, “Sources”, “Devices”, “Actions”) have tabs at the top: switch them to see the same data from another side.',
					'blubiq'
				),
				__(
					'A click on a row filters the whole page on that value.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'A one-day drop is not a problem: compare equal long periods, for example two full weeks.',
					'blubiq'
				),
				__(
					'A high “Bounce” doesn’t necessarily mean a bad page: people who find what they’re looking for right away (opening hours, a phone number) leave happy.',
					'blubiq'
				),
				__(
					'The numbers come from a cookie-free system: they may differ slightly from other tools, and that is not an error.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Understand in ten seconds whether the site is growing or declining.',
					'blubiq'
				),
				__(
					'Find out which pages and channels bring the most people.',
					'blubiq'
				),
				__( 'Decide which section to look at more deeply.', 'blubiq' ),
			],
			notFor: [
				__(
					'Know what a specific visit did: for that there is “Visits”.',
					'blubiq'
				),
				__(
					'Judge a campaign: you need “Campaigns” and “Revenue”.',
					'blubiq'
				),
			],
			example: __(
				'A pastry shop sees 420 visitors in 7 days against 310 the week before. In the “Sources” card the “Social” channel has gone up a lot: Saturday’s post worked, and it’s worth repeating.',
				'blubiq'
			),
		},
		realtime: {
			title: __( 'How to read Real time', 'blubiq' ),
			intro: __(
				'What is happening on the site right now: who is there, what pages they are looking at and where they came from.',
				'blubiq'
			),
			read: [
				__(
					'“Visitors now” counts the people active in the last 5 minutes.',
					'blubiq'
				),
				__(
					'“Views per minute” shows the peaks of the last 30 minutes.',
					'blubiq'
				),
				__(
					'“What’s happening” is the list of the latest actions; “Pages open now” says where they are.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'Few visitors right now doesn’t mean little traffic: it depends on the time and day.',
					'blubiq'
				),
				__(
					'A number that keeps going up and down is normal: people come and go.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Check right away the effect of a newsletter, post or ad that just went out.',
					'blubiq'
				),
				__(
					'See whether counting works after turning on statistics.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Draw conclusions: the numbers from a few minutes are too small, for that use “Overview”.',
					'blubiq'
				),
			],
			example: __(
				'You sent the newsletter at 10:00. At 10:05 you see 18 visitors now and almost all of them on the “Sale” page: the email is bringing people where you wanted.',
				'blubiq'
			),
		},
		pages: {
			title: __( 'How to read Pages', 'blubiq' ),
			intro: __(
				'The site’s pages with their visits. The tabs change the point of view: the most viewed, the ones people enter on and the ones they leave from.',
				'blubiq'
			),
			read: [
				__(
					'“Most viewed” tells you what interests people most.',
					'blubiq'
				),
				__(
					'“Entry pages” are the first pages people see: they are your real storefront.',
					'blubiq'
				),
				__(
					'“Exit pages” are the last ones viewed before leaving.',
					'blubiq'
				),
				__( 'A click on a row opens that page’s detail.', 'blubiq' ),
			],
			dontRead: [
				__(
					'A very frequent exit page is not necessarily wrong: the “Thank you” page after a purchase is meant to end there.',
					'blubiq'
				),
				__(
					'Few visits doesn’t mean a useless page: a contact page can count for little and be worth a lot.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Decide which pages to invest time and care in.',
					'blubiq'
				),
				__(
					'Understand where people enter, to take care of those pages first.',
					'blubiq'
				),
				__( 'Find the pages where people stop and leave.', 'blubiq' ),
			],
			notFor: [
				__(
					'See how people move from one page to another: for that there is “Paths”.',
					'blubiq'
				),
			],
			example: __(
				'A bike shop finds that 40 percent of entries (600 out of 1,500) are on a size guide page. Putting a button to the catalog there is an obvious move.',
				'blubiq'
			),
		},
		sources: {
			title: __( 'How to read Sources', 'blubiq' ),
			intro: __(
				'Where people come from: the channels (search, social, email, direct…) and the specific sites that send you visits.',
				'blubiq'
			),
			read: [
				__(
					'“Channels” groups the sources: “Direct” are those who type the address or have a bookmark.',
					'blubiq'
				),
				__(
					'“Referring sites” lists the individual sites (for example a blog that mentions you).',
					'blubiq'
				),
				__(
					'Compare quality, not just numbers: also look at the bounce and conversions of each row.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'A big “Direct” doesn’t mean everyone knows you: it also includes links opened from messaging apps and email, which often don’t say where they come from.',
					'blubiq'
				),
				__(
					'A channel with many visits but no conversions is not necessarily the best.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Understand which channels are worth taking care of.',
					'blubiq'
				),
				__(
					'Find out who talks about you and sends you people.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Measure a campaign with its parameters: for that there is “Campaigns”.',
					'blubiq'
				),
			],
			example: __(
				'A restaurant sees 300 visits from “Search” and 40 from “Social”. The site is easy to find on Google: it pays to keep hours and menu up to date, since that is what people look for.',
				'blubiq'
			),
		},
		campaigns: {
			title: __( 'How to read Campaigns', 'blubiq' ),
			intro: __(
				'Visits coming from links with UTM parameters (those bits like “utm_source” you add to the address): newsletters, ads, paid posts.',
				'blubiq'
			),
			read: [
				__(
					'“Campaign” is the name you gave, “Source” the place (for example facebook) and “Medium” the type (for example email or cpc).',
					'blubiq'
				),
				__(
					'If you have a shop, the “Revenue” column shows how much they brought in.',
					'blubiq'
				),
				__(
					'Compare campaigns over the same period and cost.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'If a link has no UTM parameters, the visit doesn’t show up here but under another channel.',
					'blubiq'
				),
				__(
					'Names written differently (Black Friday and black-friday) count as separate campaigns.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Understand which campaign pays off and which doesn’t.',
					'blubiq'
				),
				__( 'Compare two versions of the same newsletter.', 'blubiq' ),
			],
			notFor: [
				__(
					'Count the site’s normal traffic: for that there is “Sources”.',
					'blubiq'
				),
			],
			example: __(
				'You ran two ads, “spring-a” and “spring-b”. The first brings 120 visits and 6 purchases, the second 150 visits and 2 purchases: the second attracts more but sells less.',
				'blubiq'
			),
		},
		devices: {
			title: __( 'How to read Devices', 'blubiq' ),
			intro: __(
				'What people use to view the site: phone, tablet or computer, and which browsers and systems.',
				'blubiq'
			),
			read: [
				__(
					'“Device” tells you how many use a phone: usually the majority.',
					'blubiq'
				),
				__(
					'“Browser” and “System” (Chrome, Safari, Windows, iOS…) help you understand where to test the site.',
					'blubiq'
				),
				__(
					'Compare bounce and average duration between phone and computer.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'Few tablet visits doesn’t mean they can be ignored: that audience can convert well.',
					'blubiq'
				),
				__(
					'The browser may be misidentified if the visitor hides it: allow for some imprecision.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Decide whether to take care of the phone or computer version first.',
					'blubiq'
				),
				__(
					'Know which browsers to test on before publishing.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Know how fast the site is: for that there is “Real speed”.',
					'blubiq'
				),
			],
			example: __(
				'On a recipe site 78 percent of visits are from phones and the average duration is half that of computers. Better check that the recipes read well on a small screen.',
				'blubiq'
			),
		},
		places: {
			title: __( 'How to read Locations', 'blubiq' ),
			intro: __(
				'Which countries (and, if you turned it on, regions and cities) people come from, and in what language they view the site.',
				'blubiq'
			),
			read: [
				__(
					'The map colors the countries: darker means more visits.',
					'blubiq'
				),
				__(
					'“Country”, “Region”, “City” and “Language” are the table tabs; region and city appear only if you turned them on in settings.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'The location is an estimate from the network number (IP): it may land in the internet provider’s city and not the person’s.',
					'blubiq'
				),
				__(
					'People using a VPN seem to be in another country.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Understand whether the audience is local or also foreign.',
					'blubiq'
				),
				__(
					'Decide whether it’s worth translating the site or adding a language.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Know where a person lives: locations are totals and don’t say who anyone is.',
					'blubiq'
				),
			],
			example: __(
				'An agriturismo in Tuscany sees 25 percent of visits from Germany and the language “de”. A page translated into German has a good chance of bringing more bookings.',
				'blubiq'
			),
		},
		hours: {
			title: __( 'How to read Days and times', 'blubiq' ),
			intro: __(
				'When people visit the site: a “Typical week” with the days and hours of most activity.',
				'blubiq'
			),
			read: [
				__(
					'In the “Grid” each cell is a day and an hour: the darker it is, the more visits there are.',
					'blubiq'
				),
				__(
					'With “Measure” you choose whether to count “Visitors”, “Visits” or “Views”.',
					'blubiq'
				),
				__( 'The “Table” gives the same data in numbers.', 'blubiq' ),
			],
			dontRead: [
				__(
					'A period that is too short gives a typical week skewed by a single event: choose at least 30 days.',
					'blubiq'
				),
				__( 'The times are the site’s, not the visitor’s.', 'blubiq' ),
			],
			useFor: [
				__(
					'Choose when to send newsletters and publish posts.',
					'blubiq'
				),
				__(
					'Understand when it’s best to do maintenance or updates.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Know how long visits last: for that there is “Visits”.',
					'blubiq'
				),
			],
			example: __(
				'A flower shop sees its peak on Thursday and Friday between 6 and 8 pm. Sending the newsletter and running promotions then gives a better chance of being read.',
				'blubiq'
			),
		},
		visits: {
			title: __( 'How to read Visits', 'blubiq' ),
			intro: __(
				'The list of individual visits, one by one, with when each started, how long it lasted and what was done.',
				'blubiq'
			),
			read: [
				__(
					'Each row is a visit: “Start”, “Duration”, “Source”, “Device” and “Location”.',
					'blubiq'
				),
				__(
					'Open a row to see “What they did”: the pages viewed in order and the actions.',
					'blubiq'
				),
				__(
					'“Order” lets you see “Most recent”, “Longest” or those “With most pages”.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'A visit is not a person: the same person can have many.',
					'blubiq'
				),
				__(
					'A very long visit may be a tab left open, not real interest.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Understand how visitors who buy or write think.',
					'blubiq'
				),
				__(
					'Find where people who leave right away get lost.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Draw general conclusions from a single visit: use the totals in “Overview”.',
					'blubiq'
				),
				__(
					'Recognize who the person is: the data is anonymous.',
					'blubiq'
				),
			],
			example: __(
				'You order visits by “Longest” and find one of 9 minutes and 14 pages: they compared three products and then submitted the form. It’s the path you’d like to see more often.',
				'blubiq'
			),
		},
		returning: {
			title: __( 'How to read Returning visitors', 'blubiq' ),
			intro: __(
				'How many people come back to the site after the first time and after how long. It works only if you turned on “Recognize returning visitors” in settings.',
				'blubiq'
			),
			read: [
				__(
					'“Returning visits” and “Returning people” tell you how much of the audience is loyal.',
					'blubiq'
				),
				__(
					'“Time to return” goes from “The next day” to “After more than three months”: it shows the rhythm of return.',
					'blubiq'
				),
				__(
					'Compare “Returning conversion” with “First-visit conversion”: it tells you whether returning people buy or write more.',
					'blubiq'
				),
				__(
					'“Weekly cohorts” are groups of people who arrived the same week: each column (“+1 wk”, “+2 wk”…) says how many come back.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'The numbers start from the day you turned the feature on: before that there is nothing.',
					'blubiq'
				),
				__(
					'People who change browser or clear browser data look like a new person, and those who don’t give consent (if you asked) are not counted.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Understand whether the site builds an audience that comes back.',
					'blubiq'
				),
				__(
					'Choose when to write to customers again, based on how long they usually take to return.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Know who the returning people are: only an anonymous fingerprint is kept.',
					'blubiq'
				),
			],
			example: __(
				'A cooking blog has 1,200 new people a week and after 4 weeks 90 come back (about 7 percent). If your goal is loyalty, a weekly newsletter can raise that number.',
				'blubiq'
			),
		},
		journeys: {
			title: __( 'How to read Paths', 'blubiq' ),
			intro: __(
				'The most-traveled routes: the sequence of pages visitors see during the visit.',
				'blubiq'
			),
			read: [
				__(
					'Each row of the “Most frequent paths” is a sequence of pages, with how many visits followed it.',
					'blubiq'
				),
				__(
					'With “Starts from” and “Ends at” you choose a starting or ending page (or “Any page”).',
					'blubiq'
				),
				__( '“Steps” limits the length of the path.', 'blubiq' ),
			],
			dontRead: [
				__(
					'A frequent path is not necessarily the right one: it may be the most confusing.',
					'blubiq'
				),
				__(
					'Rare paths are almost always random: look at those with many visits.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'See how people reach the contact page or the cart.',
					'blubiq'
				),
				__(
					'Find pages that lead people astray and should be linked better.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Measure how many complete a specific path: for that there is “Funnels”.',
					'blubiq'
				),
			],
			example: __(
				'The most frequent path to “Book” is Home, Menu, Book (85 visits), but many also get there from “About us” (30 visits). One more “Book” button on “About us” is a simple idea.',
				'blubiq'
			),
		},
		sections: {
			title: __( 'How to read Page sections', 'blubiq' ),
			intro: __(
				'For a page made with blubiq, how much each section is seen, how far people scroll and where they click.',
				'blubiq'
			),
			read: [
				__(
					'Each section has its “Views”, “Visitors”, “Average duration” and “Bounce”.',
					'blubiq'
				),
				__(
					'“How far people scroll” shows how many people reach each point of the page.',
					'blubiq'
				),
				__(
					'The “Click map” counts “Clicks” per section, “Rage” clicks (three or more on the same spot in a second) and “Dead” clicks (on something that looks clickable and isn’t).',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'The drop toward the bottom is normal: no page is seen 100 percent all the way down.',
					'blubiq'
				),
				__(
					'Few clicks doesn’t mean a useless section: just looking at it may be enough.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Understand where people get tired and move what matters higher up.',
					'blubiq'
				),
				__(
					'Find elements that look like buttons and aren’t.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Pages not made with blubiq: blubiq sections are required.',
					'blubiq'
				),
				__(
					'Know who clicked: only points are recorded, never people.',
					'blubiq'
				),
			],
			example: __(
				'On the home page only 35 percent of people reach the pricing section, but 70 percent see the reviews. If you moved pricing above the reviews, more people would see it.',
				'blubiq'
			),
		},
		events: {
			title: __( 'How to read Actions', 'blubiq' ),
			intro: __(
				'The things people do besides looking: submit a form, add to cart, buy, click on phone, email, WhatsApp, external links or downloads.',
				'blubiq'
			),
			read: [
				__(
					'The “Action types” are listed with how many “Times” each happened, by how many “Visitors” and in how many “Visits”.',
					'blubiq'
				),
				__(
					'Open a type to see the “Details”: for example which form or which link.',
					'blubiq'
				),
				__(
					'“Visits with a conversion” counts those in which a form was submitted or a purchase made.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'“Times” can be higher than “Visits”: the same person can do the same action more than once.',
					'blubiq'
				),
				__(
					'A click on the phone is interest, not a successful call.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Understand whether the site does its job: getting people to write, call or buy.',
					'blubiq'
				),
				__(
					'Find out which buttons and links are actually used.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Know where purchases come from: for that there is “Revenue”.',
					'blubiq'
				),
			],
			example: __(
				'In one month you have 42 clicks on “WhatsApp” and 9 forms submitted. You understand customers prefer to write to you on WhatsApp: making the button more prominent makes sense.',
				'blubiq'
			),
		},
		vitals: {
			title: __( 'How to read Real speed', 'blubiq' ),
			intro: __(
				'How fast the site is for real people, measured in their browsers: loading, response to clicks, stability and server response.',
				'blubiq'
			),
			read: [
				__(
					'“Loading (LCP)” is the time before the main content appears: good if under 2.5 seconds.',
					'blubiq'
				),
				__(
					'“Response to clicks (INP)” is how long the page takes to react: good under 200 milliseconds.',
					'blubiq'
				),
				__(
					'“Stability (CLS)” measures how much the page shifts while loading (buttons that jump): better under 0.1.',
					'blubiq'
				),
				__(
					'“Server response (TTFB)” is the wait before receiving anything: good under 800 ms. Each measure is “Good”, “Needs improvement” or “Poor”.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'The value shown leaves out the worst 25 percent of cases (it is the “75th percentile” Google uses): it is not an average.',
					'blubiq'
				),
				__(
					'“No data” doesn’t mean it’s going badly: there just aren’t enough visits.',
					'blubiq'
				),
			],
			useFor: [
				__( 'Find slow pages before visitors leave.', 'blubiq' ),
				__(
					'Compare phone, tablet and computer: the phone often does worse.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Measure a page’s speed before publishing it: only real visits count here.',
					'blubiq'
				),
			],
			example: __(
				'The “Shop” page has an LCP of 4.6 seconds on phone: “Poor”. The images are too large: compressing them should bring it under 2.5 seconds.',
				'blubiq'
			),
		},
		goals: {
			title: __( 'How to read Goals', 'blubiq' ),
			intro: __(
				'The things you want visitors to do (open a page, submit a form…) and how many visits succeed.',
				'blubiq'
			),
			read: [
				__(
					'Each goal has a name and a percentage: the share of visits in which it was reached.',
					'blubiq'
				),
				__(
					'With “Edit goals” you choose whether a goal is a “Page” viewed or an “Action” taken, with an optional “Detail”.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'A goal created today has no history: look at a period starting from when you saved it.',
					'blubiq'
				),
				__(
					'A low percentage is not a failure: signing up for a course rarely exceeds 2–3 percent.',
					'blubiq'
				),
			],
			useFor: [
				__( 'Put a number on what matters for the site.', 'blubiq' ),
				__( 'See whether a change improved results.', 'blubiq' ),
			],
			notFor: [
				__(
					'Understand why they aren’t reached: for that there is “Funnels”.',
					'blubiq'
				),
			],
			example: __(
				'You set the page “Thanks for writing to us” as a goal. Out of 800 visits in a month, 24 reach it: 3 percent. After shortening the form, the next month it rises to 4.5 percent.',
				'blubiq'
			),
		},
		funnels: {
			title: __( 'How to read Funnels', 'blubiq' ),
			intro: __(
				'A series of steps you want people to take (for example product, cart, purchase) and how many people reach each one.',
				'blubiq'
			),
			read: [
				__(
					'Each step shows how many people reach it and how many are lost compared with the previous step.',
					'blubiq'
				),
				__(
					'With “Within” you choose whether the steps must happen in the same “Visit” or the same “Day”.',
					'blubiq'
				),
				__(
					'The biggest drop shows where most people are lost.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'You need at least two steps, in order: if you put them in the wrong order, the number makes no sense.',
					'blubiq'
				),
				__(
					'Losing people between two distant steps is normal: not everyone wants to buy.',
					'blubiq'
				),
			],
			useFor: [
				__( 'Find the step where the most people are lost.', 'blubiq' ),
				__(
					'Compare before and after a change to the cart or the form.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'See all possible paths: for that there is “Paths”.',
					'blubiq'
				),
			],
			example: __(
				'You set Product page, Cart, Purchase. Out of 500 people, 90 add to cart and 18 buy: the weak point is the step from cart to purchase (80 percent drop). Check shipping and payment methods.',
				'blubiq'
			),
		},
		revenue: {
			title: __( 'How to read Revenue', 'blubiq' ),
			intro: __(
				'How much the shop earns and where purchases come from: channels, sites, campaigns, devices and countries.',
				'blubiq'
			),
			read: [
				__(
					'At the top: “Revenue”, “Purchases”, “Average order” (revenue divided by purchases) and “Revenue per visit”.',
					'blubiq'
				),
				__(
					'The “Channels”, “Sites”, “Campaigns”, “Devices” and “Countries” tabs tell you who brings you the money.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'These are revenues from orders seen by the site, not accounting: returns and refunds must be checked in the shop.',
					'blubiq'
				),
				__(
					'Few purchases give shaky percentages: one more purchase changes the comparisons a lot.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Understand which channels bring sales and not just visits.',
					'blubiq'
				),
				__( 'Check whether a campaign pays for itself.', 'blubiq' ),
			],
			notFor: [
				__(
					'Do the math on taxes and invoices: use the shop.',
					'blubiq'
				),
			],
			example: __(
				'The newsletter brings 60 visits and €1,200 in revenue, search 400 visits and €900. The newsletter earns much more per visit and deserves more care.',
				'blubiq'
			),
		},
		attribution: {
			title: __( 'How to read Attribution', 'blubiq' ),
			intro: __(
				'Who to credit for a sale or conversion, when the person arrived several times from different channels.',
				'blubiq'
			),
			read: [
				__(
					'With “Model” you choose “Last touch” (credit goes to the last channel before the purchase) or “First touch” (credit goes to the first channel).',
					'blubiq'
				),
				__(
					'Each row has “Conversions”, “Share” and “Revenue” for each item chosen in “By”.',
					'blubiq'
				),
				__(
					'Compare the two models: the difference shows which channels make people discover and which make them close.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'Neither model is the truth: they are two ways of dividing the credit.',
					'blubiq'
				),
				__(
					'People who change device or browser look like a new person, so the path breaks.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Understand which channels make people discover the site and which lead to the sale.',
					'blubiq'
				),
				__(
					'Don’t cut a channel that is needed at the start but doesn’t close.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Know how much you earn in total: for that there is “Revenue”.',
					'blubiq'
				),
			],
			example: __(
				'With “Last touch” the “Direct” channel brings 30 sales; with “First touch” “Search” brings 22 more. Many discover the site on Google and then come back by typing the address: cutting search would be a mistake.',
				'blubiq'
			),
		},
		ab: {
			title: __( 'How to read A/B tests', 'blubiq' ),
			intro: __(
				'A test shows half the visitors the page as it is (A) and the other half a modified version (B), then tells you which works better toward the goal.',
				'blubiq'
			),
			read: [
				__(
					'“Visits” and “Rate” tell you, for A and for B, how many people saw the version and how many reached the goal.',
					'blubiq'
				),
				__(
					'“Probability that B is better” goes from 0 to 100 percent: above 95 percent is a good sign that B really wins.',
					'blubiq'
				),
				__(
					'The result is “A wins”, “B wins” or “No clear difference”.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'Don’t stop the test on the first day B seems ahead: with few visits the result is random.',
					'blubiq'
				),
				__(
					'“No clear difference” is not a failure: it means that change doesn’t matter.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Choose between two texts or two images with numbers instead of gut feeling.',
					'blubiq'
				),
				__(
					'Apply the winning version with one click, with “Apply B” or “Keep A”.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Testing many changes at once: change one thing at a time.',
					'blubiq'
				),
				__(
					'Sites with very few visits: you need hundreds of visits per version.',
					'blubiq'
				),
			],
			example: __(
				'You try a different headline on the services page. After three weeks A has 4 requests out of 310 visits (1.3 percent) and B has 11 out of 305 (3.6 percent), with a 98 percent probability that B is better: you apply B.',
				'blubiq'
			),
		},
		explore: {
			title: __( 'How to read Explore', 'blubiq' ),
			intro: __(
				'A table you build yourself: choose what to put in the “Rows” and “Columns” to cross the data the way you need.',
				'blubiq'
			),
			read: [
				__(
					'The “Rows” are what you want to compare (for example pages), the “Columns” the measures or categories to split them by.',
					'blubiq'
				),
				__(
					'Each cell is the crossing of a row and a column.',
					'blubiq'
				),
				__(
					'Change one choice at a time to understand what moves.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'Cells with tiny numbers say nothing: don’t compare them.',
					'blubiq'
				),
				__(
					'Two numbers rising together doesn’t mean one makes the other rise.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Answer questions the other sections don’t cover.',
					'blubiq'
				),
				__(
					'Compare, for example, channels and devices together.',
					'blubiq'
				),
			],
			notFor: [
				__( 'Quick checks: for the trend use “Overview”.', 'blubiq' ),
			],
			example: __(
				'You put channels in the rows and devices in the columns: you find that visits from “Social” are almost all from phones. So the landing page for posts needs to be tuned for small screens.',
				'blubiq'
			),
		},
		cleanup: {
			title: __( 'How to use Table cleanup', 'blubiq' ),
			intro: __(
				'Here you delete old or no longer useful statistics data, to keep the database light or to comply with privacy rules.',
				'blubiq'
			),
			read: [
				__(
					'“Table by table” lists each group of data with the “Rows” it contains and the “Size” it takes.',
					'blubiq'
				),
				__(
					'“Days to keep” removes old detail: the totals per day remain, which is enough for charts.',
					'blubiq'
				),
				__(
					'“Delete the period” removes the data between the two dates “From” and “To”.',
					'blubiq'
				),
				__(
					'“Delete the page” removes a page’s data using its “Page ID”; “Empty the click map” and “Forget returning visitors” reset that data.',
					'blubiq'
				),
			],
			dontRead: [
				__(
					'Deleting is permanent: there is no undo, make a copy with bqBackup first if you need the data.',
					'blubiq'
				),
				__(
					'A large “Size” is not a problem in itself: it matters only if your space is limited.',
					'blubiq'
				),
			],
			useFor: [
				__(
					'Lighten the database of a site with many visits.',
					'blubiq'
				),
				__(
					'Remove the data of a test page or a wrong period.',
					'blubiq'
				),
				__(
					'Honor a deletion request or start from scratch with “Delete everything”.',
					'blubiq'
				),
			],
			notFor: [
				__(
					'Correct today’s numbers: removing rows doesn’t make them more accurate.',
					'blubiq'
				),
			],
			example: __(
				'The site has 2 million visit rows and the database weighs 600 MB. With “Days to keep” at 30 you delete the oldest detail and then use “Optimize tables”: the charts stay the same and the space is freed.',
				'blubiq'
			),
		},
	};
	return guides[ view ] ?? null;
}

 
export function settingGuide( key: 'dnt' | 'heatmap' | 'vitals' | 'search' ): {
	title: string;
	what: string;
	how: string[];
	useful: string[];
} {
	switch ( key ) {
		case 'dnt':
			return {
				title: __(
					'Do Not Track and Global Privacy Control',
					'blubiq'
				),
				what: __(
					'These are two signals the browser can send to say “I don’t want to be tracked”. With this option on, the site respects them and doesn’t count those visitors.',
					'blubiq'
				),
				how: [
					__(
						'When a visit arrives with either signal on, nothing is recorded: no views and no actions.',
						'blubiq'
					),
					__( 'Other visitors are counted as before.', 'blubiq' ),
					__(
						'People using Brave, Firefox with protections on or certain extensions often send this signal, so the numbers may drop.',
						'blubiq'
					),
				],
				useful: [
					__(
						'If you want to be as respectful as possible of visitors’ privacy.',
						'blubiq'
					),
					__(
						'If your audience cares about privacy and you want to show that the site listens to their choices.',
						'blubiq'
					),
					__(
						'Leave it off if you need the most complete traffic estimate: blubiq’s statistics are already cookie-free and anonymous.',
						'blubiq'
					),
				],
			};
		case 'heatmap':
			return {
				title: __( 'Click heatmap', 'blubiq' ),
				what: __(
					'Shows where in the sections people click, so you can see in the editor which parts attract and which don’t, and where clicks lead nowhere.',
					'blubiq'
				),
				how: [
					__(
						'The browser sends only the click position inside the section, on a grid: it doesn’t record who clicked or in what order.',
						'blubiq'
					),
					__(
						'It also counts “rage” clicks (three or more on the same spot in a second) and “dead” clicks (on something that isn’t a link, button or field).',
						'blubiq'
					),
					__(
						'Only totals per spot are kept, for 90 days: it is light data and doesn’t weigh on the site.',
						'blubiq'
					),
				],
				useful: [
					__(
						'When a section has many visits but few results and you want to understand where people look.',
						'blubiq'
					),
					__(
						'To find images or headings that look clickable but aren’t.',
						'blubiq'
					),
					__(
						'To fix buttons that don’t respond and annoy people.',
						'blubiq'
					),
				],
			};
		case 'vitals':
			return {
				title: __( 'Real page speed', 'blubiq' ),
				what: __(
					'Measures how fast the site is for real people, in their browsers, with the same indicators Google uses (Core Web Vitals).',
					'blubiq'
				),
				how: [
					__(
						'The visitor’s browser measures loading, response to clicks, page stability and server response, and sends the numbers along with the view.',
						'blubiq'
					),
					__(
						'Only measurements as numbers are saved, no data about the person. They stay for the days of detail you keep.',
						'blubiq'
					),
					__(
						'The load on the site is minimal: a few extra digits for each view.',
						'blubiq'
					),
				],
				useful: [
					__(
						'When you want to know which pages are slow for customers and not in a lab test.',
						'blubiq'
					),
					__(
						'To check the effect of cache, lighter images or new hosting.',
						'blubiq'
					),
					__( 'To improve how Google rates the site.', 'blubiq' ),
				],
			};
		case 'search':
			return {
				title: __( 'Site searches', 'blubiq' ),
				what: __(
					'Saves what visitors search for with your site’s search and how many searches find nothing, so you understand what is missing.',
					'blubiq'
				),
				how: [
					__(
						'When a visitor uses search, the searched text is saved among the “Actions”, with the number of results.',
						'blubiq'
					),
					__(
						'The text may contain personal data: searches with emails, phone numbers or tax codes are discarded.',
						'blubiq'
					),
					__(
						'It is off by default: you turn it on. If you turn it on, the privacy policy must say so.',
						'blubiq'
					),
				],
				useful: [
					__(
						'When you have many products or content items and want to know what people search for most.',
						'blubiq'
					),
					__(
						'To find searches with no results: they are ideas for new pages or products.',
						'blubiq'
					),
					__(
						'To understand which words customers use for your things.',
						'blubiq'
					),
				],
			};
	}
}
