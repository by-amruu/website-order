CREATE TABLE `orders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`order_code` text NOT NULL,
	`tanggal_masuk` text NOT NULL,
	`nama_klien` text NOT NULL,
	`kategori_desain` text NOT NULL,
	`detail_paket` text NOT NULL,
	`deadline` text NOT NULL,
	`status_pengerjaan` text DEFAULT 'Pending' NOT NULL,
	`harga_dasar` integer DEFAULT 0 NOT NULL,
	`tambahan_rush_fee` integer DEFAULT 0 NOT NULL,
	`dp_dibayar` integer DEFAULT 0 NOT NULL,
	`pelunasan_dibayar` integer DEFAULT 0 NOT NULL,
	`metode_bayar` text,
	`terakhir_ditagih` text,
	`catatan` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_order_code_unique` ON `orders` (`order_code`);