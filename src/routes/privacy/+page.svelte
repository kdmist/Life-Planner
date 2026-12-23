<svelte:head>
	<title>Privacy · Life Planner</title>
</svelte:head>

<main class="mx-auto max-w-160 px-4.5 py-12 text-[15px] leading-relaxed text-soft [&_h2]:mt-9 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
	<a class="text-[13px] text-[#b3abff] hover:text-white" href="/">← Back to your planner</a>
	<h1 class="mt-5 text-3xl font-bold text-ink">Privacy</h1>

	<h2>Without an account</h2>
	<p>
		Everything you write stays in your browser, on your device. It is not sent to us. If you clear
		your browser’s data, it is gone.
	</p>

	<h2>With an account</h2>
	<p>We store this, so your planner is the same on all your devices:</p>
	<ul>
		<li>Your name, email address and the address of your profile picture, which we get from Google</li>
		<li>Everything in your planner: tasks, events, habits, goals, journal, notes, focus sessions and settings</li>
		<li>For each sign-in: the time, the IP address and the type of browser</li>
	</ul>
	<p>
		We use it to run the planner and for nothing else. We don’t sell it, show ads or track what you
		do. The only cookies are the ones that sign you in.
	</p>

	<h2>Who can see it</h2>
	<p>
		Other people who use the planner can’t see anything of yours. The data travels and is stored
		encrypted, but it is <strong class="text-ink">not end-to-end encrypted</strong>: whoever runs this
		planner has access to the database and could technically read what is in it, your journal
		included. Keep that in mind when you decide what to write.
	</p>

	<h2>Where it is</h2>
	<p>
		In Frankfurt, Germany. Neon runs the database and Vercel runs the website, both on our behalf.
		Google handles signing in.
	</p>

	<h2>Taking it out, or deleting it</h2>
	<p>
		In Settings you can export everything to a file, or delete your account. Deleting removes your
		account and your planner from the database straight away. Backups of the database can still hold
		them for a short time after that.
	</p>
</main>
