import type {UpdateInfo} from 'builder-util-runtime'
import type {BrowserWindow} from 'electron'
import {getSettings} from './settings.ts'
import {createRequire} from 'node:module'

const require = createRequire(import.meta.url)
const {app, dialog} = require('electron') as typeof import('electron')
const {autoUpdater, NsisUpdater} =
	require('electron-updater') as typeof import('electron-updater')

type GetWindow = () => BrowserWindow | null
type ForceQuit = () => void

let configured = false
let checking = false
let silentCheck = true
let getWindow: GetWindow = () => null
let forceQuit: ForceQuit = () => {}

async function showBox(
	options: Electron.MessageBoxOptions,
): Promise<Electron.MessageBoxReturnValue> {
	const win = getWindow()
	if (win) return dialog.showMessageBox(win, options)
	return dialog.showMessageBox(options)
}

function configureUpdater(): void {
	if (configured) return
	configured = true

	autoUpdater.autoDownload = false
	autoUpdater.autoInstallOnAppQuit = true

	// Unsigned builds: skip Authenticode checks until signing lands.
	if (autoUpdater instanceof NsisUpdater) {
		autoUpdater.verifyUpdateCodeSignature = async () => null
	}

	autoUpdater.on('error', (error: Error) => {
		checking = false
		console.error('[updater]', error)
		if (!silentCheck) {
			void showBox({
				type: 'error',
				title: 'Update Error',
				message: 'Could not check for updates.',
				detail: error.message,
			})
		}
	})

	autoUpdater.on('update-available', (info: UpdateInfo) => {
		checking = false
		void promptDownload(info)
	})

	autoUpdater.on('update-not-available', () => {
		checking = false
		if (!silentCheck) {
			void showBox({
				type: 'info',
				title: 'No Updates',
				message: 'You are running the latest version of OctoDock.',
			})
		}
	})

	autoUpdater.on('update-downloaded', (info: UpdateInfo) => {
		void promptInstall(info)
	})
}

async function promptDownload(info: UpdateInfo): Promise<void> {
	const result = await showBox({
		type: 'info',
		title: 'Update Available',
		message: `OctoDock ${info.version} is available.`,
		detail: 'Download and install this update?',
		buttons: ['Download', 'Later'],
		defaultId: 0,
		cancelId: 1,
	})
	if (result.response === 0) {
		try {
			await autoUpdater.downloadUpdate()
		} catch (error) {
			console.error('[updater] download failed', error)
			void showBox({
				type: 'error',
				title: 'Download Failed',
				message: 'Could not download the update.',
				detail: error instanceof Error ? error.message : String(error),
			})
		}
	}
}

async function promptInstall(info: UpdateInfo): Promise<void> {
	const result = await showBox({
		type: 'info',
		title: 'Update Ready',
		message: `OctoDock ${info.version} has been downloaded.`,
		detail: 'Restart now to install the update?',
		buttons: ['Restart', 'Later'],
		defaultId: 0,
		cancelId: 1,
	})
	if (result.response === 0) {
		forceQuit()
		autoUpdater.quitAndInstall(false, true)
	}
}

export async function checkForUpdates(options?: {
	silent?: boolean
}): Promise<void> {
	if (!app.isPackaged) {
		if (!options?.silent) {
			void showBox({
				type: 'info',
				title: 'Updates',
				message: 'Update checks are only available in packaged builds.',
			})
		}
		return
	}

	configureUpdater()
	if (checking) return
	checking = true
	silentCheck = options?.silent ?? false

	try {
		await autoUpdater.checkForUpdates()
	} catch (error) {
		checking = false
		console.error('[updater] check failed', error)
		if (!silentCheck) {
			void showBox({
				type: 'error',
				title: 'Update Error',
				message: 'Could not check for updates.',
				detail: error instanceof Error ? error.message : String(error),
			})
		}
	}
}

export function initAutoUpdater(
	getWin: GetWindow,
	onForceQuit: ForceQuit,
): void {
	getWindow = getWin
	forceQuit = onForceQuit

	if (!app.isPackaged) return

	configureUpdater()

	if (getSettings().autoCheckUpdates) {
		setTimeout(() => {
			void checkForUpdates({silent: true})
		}, 5000)
	}
}
