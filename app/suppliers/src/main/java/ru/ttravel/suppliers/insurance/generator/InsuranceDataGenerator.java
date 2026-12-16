package ru.ttravel.suppliers.insurance.generator;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.suppliers.insurance.domain.InsuranceProgram;
import ru.ttravel.suppliers.insurance.repository.InsuranceProgramRepository;
import ru.ttravel.suppliers.insurance.domain.InsuranceCoverageLevel;
import ru.ttravel.suppliers.insurance.repository.InsuranceCoverageLevelRepository;
import ru.ttravel.suppliers.insurance.domain.InsuranceActivityType;
import ru.ttravel.suppliers.insurance.repository.InsuranceActivityTypeRepository;
import ru.ttravel.suppliers.insurance.domain.InsuranceOption;
import ru.ttravel.suppliers.insurance.repository.InsuranceOptionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Fills the insurance simulator with test data on startup.
 * Runs only when the database has no programs yet.
 * <p>
 * All amounts are in kopecks, currency is RUB. Insurance has no stock, so
 * unlike flights and hotels there is no availability calendar to generate:
 * only programs and age coefficients.
 */
@Component
public class InsuranceDataGenerator implements ApplicationRunner {

    private final InsuranceProgramRepository programs;
    private final InsuranceCoverageLevelRepository levels;
    private final InsuranceActivityTypeRepository activities;
    private final InsuranceOptionRepository options;

    private static final Logger log = LoggerFactory.getLogger(InsuranceDataGenerator.class);

    public InsuranceDataGenerator(InsuranceProgramRepository programs,
                                  InsuranceCoverageLevelRepository levels,
                                  InsuranceActivityTypeRepository activities,
                                  InsuranceOptionRepository options) {
        this.programs = programs;
        this.levels = levels;
        this.activities = activities;
        this.options = options;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (programs.count() > 0) {
            log.info("Insurance data already exists, generation skipped");
            return;
        }
        log.info("Insurance generation started");
        InsuranceProgram med = programs.save(
                new InsuranceProgram("MED", "Медицинские расходы", "WORLD", 15_000L, "RUB", true));
        programs.save(
                new InsuranceProgram("DEMO_INACTIVE", "Demo: снята с продажи", "WORLD", 15_000L, "RUB", false));

        levels.saveAll(List.of(
                new InsuranceCoverageLevel(med, 35_000L, "EUR", new BigDecimal("1.00")),
                new InsuranceCoverageLevel(med, 50_000L, "EUR", new BigDecimal("1.20")),
                new InsuranceCoverageLevel(med, 100_000L, "EUR", new BigDecimal("1.80"))));

        activities.saveAll(List.of(
                new InsuranceActivityType("CALM", "Спокойный отдых",
                        "Фитнес, бег, плавание", new BigDecimal("1.00"), true),
                new InsuranceActivityType("ACTIVE", "Активный отдых",
                        "Мопед, серфинг, горные лыжи", new BigDecimal("1.30"), true),
                new InsuranceActivityType("DANGEROUS", "Опасные виды спорта",
                        "Вейкборд, фрирайд, борьба", new BigDecimal("1.80"), true),
                new InsuranceActivityType("PROFESSIONAL", "Профессиональный спорт",
                        "Соревнования, тренировки и сборы", new BigDecimal("2.50"), true)));

        options.saveAll(List.of(
                new InsuranceOption("ACCIDENT", "Несчастный случай",
                        "Компенсация при тяжком вреде здоровью или жизни в результате несчастного случая во время поездки",
                        12_200L, true),
                new InsuranceOption("ALCOHOL", "Алкогольное опьянение",
                        "Медицинские расходы, если травма получена в состоянии алкогольного опьянения",
                        16_500L, true),
                new InsuranceOption("DOCUMENTS", "Утеря документов",
                        "Расходы на восстановление документов, потерянных в поездке",
                        34_100L, true),
                new InsuranceOption("LEGAL", "Юридическая помощь",
                        "Расходы на консультацию юриста во время поездки",
                        34_100L, true)));
        log.info("Insurance generation finished: programs={}", programs.count());
    }
}