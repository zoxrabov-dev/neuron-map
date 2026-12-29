// Yoxlamalar istifadəçinin öz ~/.tor qovluğuna toxunmur: torun kompüterə aid açarı müvəqqəti qovluqdan götürülür
import os from 'node:os'; import path from 'node:path'; process.env.TOR_EV ??= path.join(os.tmpdir(), 'tor-sinaq-ev');
