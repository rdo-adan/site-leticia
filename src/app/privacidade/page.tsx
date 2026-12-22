import type { ReactNode } from "react";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { absoluteUrl, SITE_CONFIG } from "@/lib/site-config";

export const metadata = {
  alternates: { canonical: absoluteUrl("/privacidade/") },
  title: "Política de Privacidade | Dra. Letícia Cabeça",
  description:
    "Como a Dra. Letícia Cabeça coleta, usa e protege seus dados pessoais e de saúde, de acordo com a LGPD (Lei 13.709/2018).",
};

const UPDATED_AT = "11 de dezembro de 2026";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl font-semibold text-wine-900 sm:text-3xl">{title}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink-700">{children}</div>
    </section>
  );
}

export default function PrivacidadePage() {
  return (
    <>
      <BreadcrumbJsonLd name="Política de Privacidade" path="/privacidade/" />
      <section className="bg-cream-editorial py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-5">
          <p className="font-sans text-xs font-semibold tracking-[0.2em] text-wine-700 uppercase">LGPD</p>
          <h1 className="mt-3 font-display text-4xl font-semibold text-wine-900 sm:text-5xl">
            Política de Privacidade
          </h1>
          <p className="mt-4 text-sm text-ink-500">Última atualização: {UPDATED_AT}</p>
        </div>
      </section>

      <article className="bg-white pb-20 pt-4 sm:pb-28">
        <div className="mx-auto max-w-3xl px-5">
          <Section title="1. Quem cuida dos seus dados">
            <p>
              A controladora dos dados é {SITE_CONFIG.fullName}, nutricionista ({SITE_CONFIG.crn}).
              Para qualquer assunto de privacidade, inclusive para exercer seus direitos, escreva para{" "}
              <a className="text-wine-800 underline" href={`mailto:${SITE_CONFIG.email}`}>
                {SITE_CONFIG.email}
              </a>
              .
            </p>
          </Section>

          <Section title="2. Quais dados coletamos">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Cadastro e contato:</strong> nome, e-mail, telefone/WhatsApp, CPF (exigido para emitir
                cobranças) e mensagens enviadas pelo site. No perfil da Área do Paciente, se você quiser: foto,
                endereço, data de nascimento e profissão.
              </li>
              <li>
                <strong>Dados de saúde (dados sensíveis):</strong> respostas da anamnese, medidas, exames, fotos
                corporais e demais informações necessárias ao atendimento nutricional.
              </li>
              <li>
                <strong>Pagamento e agenda:</strong> plano escolhido, status do pagamento e horários de consulta. Não
                guardamos números de cartão; eles ficam com o processador de pagamentos.
              </li>
              <li>
                <strong>Navegação:</strong> preferência de idioma, sessão de login e, somente se você aceitar,
                cookies de medição e anúncios (veja o item 6).
              </li>
            </ul>
          </Section>

          <Section title="3. Para que usamos e com qual base legal">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Prestar o atendimento nutricional</strong> (anamnese, plano alimentar, acompanhamento):
                execução do contrato (art. 7º, V) e, para dados de saúde, tutela da saúde por profissional de saúde
                (art. 11, II, “f”) e o seu consentimento específico dado na anamnese (art. 11, I).
              </li>
              <li>
                <strong>Cobrança e emissão de documentos fiscais:</strong> execução do contrato e cumprimento de
                obrigação legal (art. 7º, II e V).
              </li>
              <li>
                <strong>Guarda do prontuário:</strong> cumprimento de obrigação legal e regulatória do Conselho
                Federal de Nutricionistas (art. 7º, II).
              </li>
              <li>
                <strong>Responder contatos e enviar materiais gratuitos que você pediu:</strong> seu consentimento ou
                procedimentos preliminares a um contrato (art. 7º, I e V).
              </li>
              <li>
                <strong>Medir visitas e anunciar no Google e na Meta:</strong> somente com o seu consentimento
                (art. 7º, I), que pode ser retirado a qualquer momento.
              </li>
            </ul>
            <p>Seus dados de saúde nunca são vendidos nem usados para publicidade.</p>
          </Section>

          <Section title="4. Análise das fotos com apoio de inteligência artificial">
            <p>
              Quando você envia fotos na anamnese, elas podem passar por uma pré-análise automática (Google Gemini)
              que ajuda a nutricionista a organizar a avaliação. Essa pré-análise <strong>não é diagnóstico</strong>:
              toda conclusão é revisada pela Dra. Letícia. As fotos são usadas só para o seu atendimento.
            </p>
          </Section>

          <Section title="5. Com quem compartilhamos">
            <p>Somente com fornecedores necessários para o serviço funcionar, que tratam os dados em nosso nome:</p>
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>Supabase</strong>: banco de dados, login e armazenamento de arquivos.</li>
              <li><strong>Cloudflare</strong>: hospedagem e segurança do site.</li>
              <li><strong>Asaas</strong>: cobranças por Pix, boleto e cartão.</li>
              <li><strong>Cal.com</strong>: agendamento das consultas por vídeo.</li>
              <li><strong>Resend</strong>: envio de e-mails de confirmação.</li>
              <li><strong>Google (Gemini)</strong>: pré-análise das fotos, quando usada.</li>
              <li><strong>{SITE_CONFIG.deliveryAppName}</strong>: aplicativo de entrega do plano alimentar.</li>
              <li>
                <strong>Google e Meta (anúncios)</strong>: apenas dados de navegação, e só se você aceitar os
                cookies.
              </li>
            </ul>
            <p>
              Alguns desses fornecedores guardam dados em servidores fora do Brasil. Nesses casos a transferência
              internacional segue o art. 33 da LGPD, com cláusulas contratuais e medidas de segurança adequadas.
            </p>
          </Section>

          <Section title="6. Cookies">
            <p>
              <strong>Essenciais</strong> (sempre ativos): mantêm seu login e sua escolha de idioma. Sem eles o site
              não funciona.
            </p>
            <p>
              <strong>Marketing</strong> (opcionais): Google Analytics/Google Ads e Meta Pixel, usados para saber
              quais anúncios trazem visitas. Só são carregados se você clicar em “Aceitar” no aviso de cookies. Você
              pode mudar sua escolha a qualquer momento em “Preferências de cookies”, no rodapé do site.
            </p>
          </Section>

          <Section title="7. Por quanto tempo guardamos">
            <p>
              Dados do prontuário e da anamnese são guardados pelo prazo exigido pelas normas do Conselho Federal
              de Nutricionistas. Dados de cobrança, pelo prazo da legislação fiscal. Contatos e cadastros sem
              atendimento podem ser apagados a seu pedido a qualquer momento.
            </p>
          </Section>

          <Section title="8. Como protegemos">
            <p>
              Conexão criptografada (HTTPS), acesso por login, regras no banco de dados que impedem um paciente de
              ver os dados de outro, acesso administrativo restrito à nutricionista e monitoramento de segurança do
              código.
            </p>
          </Section>

          <Section title="9. Seus direitos">
            <p>
              Você pode pedir, a qualquer momento: confirmação e acesso aos seus dados, correção, anonimização ou
              eliminação do que não for obrigatório guardar, portabilidade, informação sobre com quem compartilhamos
              e a revogação do consentimento (art. 18 da LGPD). Basta escrever para{" "}
              <a className="text-wine-800 underline" href={`mailto:${SITE_CONFIG.email}`}>
                {SITE_CONFIG.email}
              </a>
              . Respondemos em até 15 dias. Você também pode reclamar à Autoridade Nacional de Proteção de Dados
              (ANPD).
            </p>
          </Section>

          <Section title="10. Mudanças nesta política">
            <p>
              Se esta política mudar, a data no topo será atualizada e, quando a mudança afetar os cookies, o aviso
              voltará a aparecer para você escolher de novo.
            </p>
          </Section>
        </div>
      </article>
    </>
  );
}
