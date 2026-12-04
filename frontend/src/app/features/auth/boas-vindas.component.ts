import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeToggleComponent } from '../../shared/components/theme-toggle.component';

@Component({
  selector: 'app-boas-vindas',
  standalone: true,
  imports: [RouterLink, ThemeToggleComponent],
  template: `
    <div class="relative min-h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-8">
      <!-- Imagens decorativas ao fundo, nos cantos -->
      <img
        src="boas-vindas-esquerda.svg"
        alt=""
        aria-hidden="true"
        class="anim-flutuar pointer-events-none select-none absolute -left-28 -bottom-12 w-56 sm:-left-24 sm:-bottom-10 sm:w-64 lg:-left-16 lg:bottom-0 lg:w-80 xl:left-0 xl:w-[25rem] opacity-35 sm:opacity-45 lg:opacity-80 xl:opacity-100"
        style="--rot: 0deg"
      />
      <img
        src="boas-vindas-direita.svg"
        alt=""
        aria-hidden="true"
        class="anim-flutuar pointer-events-none select-none absolute -right-28 -top-12 w-56 sm:-right-24 sm:-top-10 sm:w-64 lg:-right-16 lg:top-0 lg:w-80 xl:right-0 xl:w-[25rem] opacity-35 sm:opacity-45 lg:opacity-80 xl:opacity-100"
        style="--rot: 0deg; animation-delay: -3.5s"
      />

      <div class="absolute top-4 right-4 z-20"><app-theme-toggle /></div>

      <div class="relative z-10 sm:mx-auto sm:w-full sm:max-w-xl text-center">
        <div class="anim-subir mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-2xl shadow-lg shadow-blue-600/30">
          AF
        </div>
        <h1 class="anim-subir mt-6 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white" style="animation-delay: 80ms">
          Bem-vindo ao Agenda Fácil
        </h1>
        <p class="anim-subir mt-3 text-base text-slate-600 dark:text-slate-300" style="animation-delay: 160ms">
          Gestão rápida de agenda e contatos para o seu negócio, em um só lugar.
        </p>

        <ul class="mt-8 grid gap-3 text-left sm:grid-cols-3">
          <li class="anim-subir bg-white/90 dark:bg-slate-900/80 backdrop-blur rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm" style="animation-delay: 240ms">
            <p class="text-sm font-semibold text-slate-900 dark:text-white">Agenda</p>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">Organize seus atendimentos e evite conflitos de horário.</p>
          </li>
          <li class="anim-subir bg-white/90 dark:bg-slate-900/80 backdrop-blur rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm" style="animation-delay: 320ms">
            <p class="text-sm font-semibold text-slate-900 dark:text-white">Clientes</p>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">Mantenha o cadastro e o histórico de cada cliente.</p>
          </li>
          <li class="anim-subir bg-white/90 dark:bg-slate-900/80 backdrop-blur rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm" style="animation-delay: 400ms">
            <p class="text-sm font-semibold text-slate-900 dark:text-white">Contatos</p>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">Tenha todos os contatos do negócio à mão.</p>
          </li>
        </ul>

        <div class="anim-subir mt-8 flex flex-col sm:flex-row gap-3 justify-center" style="animation-delay: 480ms">
          <a
            routerLink="/login"
            class="py-3 px-7 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold text-sm shadow-md shadow-blue-600/20 transition"
          >
            Entrar
          </a>
          <a
            routerLink="/cadastro"
            class="py-3 px-7 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm transition"
          >
            Criar conta grátis
          </a>
        </div>
      </div>
    </div>
  `
})
export class BoasVindasComponent {}
