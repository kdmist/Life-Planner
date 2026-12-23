declare global {
	namespace App {
		interface PageState {
			/** Section shown in a window over the current page */
			section?:
				| 'calendar'
				| 'tasks'
				| 'habits'
				| 'goals'
				| 'journal'
				| 'notes'
				| 'focus'
				| 'settings';
			/** Day the calendar opens on, YYYY-MM-DD */
			date?: string;
			/** Id of the task, habit, goal, entry or note to open */
			item?: string;
		}
	}
}

export {};
