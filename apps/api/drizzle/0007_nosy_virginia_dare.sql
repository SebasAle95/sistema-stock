CREATE TYPE "public"."tipo_movimiento_cuenta" AS ENUM('venta', 'pago', 'ajuste_debito', 'ajuste_credito', 'anulacion_venta', 'devolucion');--> statement-breakpoint
CREATE TABLE "clientes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"nombre_normalizado" text NOT NULL,
	"tipo_documento" text,
	"numero_documento" text,
	"cuit" text,
	"telefono" text,
	"notas" text,
	"activo" boolean DEFAULT true NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clientes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "movimientos_cuenta" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cliente_id" uuid NOT NULL,
	"venta_id" uuid,
	"tipo" "tipo_movimiento_cuenta" NOT NULL,
	"monto" numeric(12, 2) NOT NULL,
	"medio_pago" text,
	"nota" text,
	"usuario_id" uuid NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "movimientos_cuenta" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "ventas" ADD COLUMN "cliente_id" uuid;--> statement-breakpoint
ALTER TABLE "movimientos_cuenta" ADD CONSTRAINT "movimientos_cuenta_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimientos_cuenta" ADD CONSTRAINT "movimientos_cuenta_venta_id_ventas_id_fk" FOREIGN KEY ("venta_id") REFERENCES "public"."ventas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimientos_cuenta" ADD CONSTRAINT "movimientos_cuenta_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "clientes_cuit_unico" ON "clientes" USING btree ("cuit");--> statement-breakpoint
CREATE UNIQUE INDEX "clientes_documento_unico" ON "clientes" USING btree ("tipo_documento","numero_documento");--> statement-breakpoint
CREATE INDEX "clientes_nombre_normalizado_idx" ON "clientes" USING btree ("nombre_normalizado");--> statement-breakpoint
CREATE INDEX "movimientos_cuenta_cliente_idx" ON "movimientos_cuenta" USING btree ("cliente_id","creado_en");--> statement-breakpoint
CREATE UNIQUE INDEX "movimientos_cuenta_venta_tipo_unico" ON "movimientos_cuenta" USING btree ("venta_id","tipo");--> statement-breakpoint
ALTER TABLE "ventas" ADD CONSTRAINT "ventas_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE restrict ON UPDATE no action;